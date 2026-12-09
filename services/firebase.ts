import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import {
  getAuth,
  Auth,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import {
  getDatabase,
  ref,
  get,
  set,
  push,
  onValue,
  Database,
  remove,
} from "firebase/database";
import {
  Order,
  AnalyticsData,
  User,
  Product,
  SupportMessage,
  CloudBackupSnapshot,
  InventoryLog,
  PromotionCard,
} from "../types";
import { ADMIN_EMAILS } from "../constants";
import { mirrorBackupToSupabase } from "./supabase";

const firebaseConfig = {
  apiKey: "AIzaSyDxwOasJWzR6uU9aWJ45u6WUgZRAMP3NdA",
  authDomain: "next-tech-2ed10.firebaseapp.com",
  databaseURL: "https://next-tech-2ed10-default-rtdb.firebaseio.com",
  projectId: "next-tech-2ed10",
  storageBucket: "next-tech-2ed10.firebasestorage.app",
  messagingSenderId: "157161682097",
  appId: "1:157161682097:web:ba8093c6b1d7a0e3a89e90",
  measurementId: "G-SK32PG3TYZ",
};

const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);
export const db: Database = getDatabase(app);

export const analytics =
  typeof window !== "undefined"
    ? isSupported().then((yes) => (yes ? getAnalytics(app) : null))
    : null;

// Uses the live public catalog node in Firebase RTDB and strictly filters for addedByAdmin === true
// so legacy non-admin entries never appear in the store.
const CATALOG_NODE = "seller_products";
const PROMOTIONS_NODE = `${CATALOG_NODE}/__hot_promotions`;

const LOCAL_BACKUP_KEY = "nexota_inventory_backup_cache";
const LOCAL_SNAPSHOTS_KEY = "nexota_inventory_backup_history";
const LOCAL_LOGS_KEY = "nexota_inventory_logs_cache";
const LOCAL_PROMOTIONS_KEY = "nexota_hot_promotions_cache";

export const isAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
};

// --- Authentication ---
export const onAuthStateChanged = (callback: (user: User | null) => void) => {
  return firebaseOnAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      try {
        const profile = await getUserProfile(firebaseUser.uid);
        const email = profile?.email || firebaseUser.email || "";
        const role: User["role"] = isAdminEmail(email) || profile?.role === "admin" ? "admin" : "customer";
        callback({
          id: firebaseUser.uid,
          email,
          name: profile?.name || firebaseUser.displayName || "Customer",
          phone: profile?.phone || "",
          isLoggedIn: true,
          role,
        });
      } catch (error) {
        console.error("Firebase Auth State Fetch Error:", error);
        const email = firebaseUser.email || "";
        callback({
          id: firebaseUser.uid,
          email,
          name: firebaseUser.displayName || "Customer",
          isLoggedIn: true,
          role: isAdminEmail(email) ? "admin" : "customer",
        });
      }
    } else {
      callback(null);
    }
  });
};

export const signUp = async (email: string, pass: string, name: string) => {
  const result = await createUserWithEmailAndPassword(auth, email, pass);
  await updateProfile(result.user, { displayName: name });
  const userData: User = {
    id: result.user.uid,
    email,
    name,
    isLoggedIn: true,
    role: isAdminEmail(email) ? "admin" : "customer",
  };
  await syncUserProfile(result.user.uid, userData);
  return userData;
};

export const signIn = async (email: string, pass: string) => {
  const result = await signInWithEmailAndPassword(auth, email, pass);
  return await getUserProfile(result.user.uid);
};

export const resetPassword = async (email: string) => {
  await sendPasswordResetEmail(auth, email);
};

export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const firebaseUser = result.user;

  const profile = await getUserProfile(firebaseUser.uid);
  if (!profile) {
    const email = firebaseUser.email || "";
    const userData: User = {
      id: firebaseUser.uid,
      email,
      name: firebaseUser.displayName || "Customer",
      isLoggedIn: true,
      role: isAdminEmail(email) ? "admin" : "customer",
    };
    await syncUserProfile(firebaseUser.uid, userData);
    return userData;
  }
  return profile;
};

export const signOut = async () => {
  await firebaseSignOut(auth);
  localStorage.removeItem("nexota_session");
};

export const syncUserProfile = async (uid: string, data: Partial<User>) => {
  if (!db || !uid || uid === "undefined") return;
  try {
    const userRef = ref(db, `users/${uid}`);
    const snapshot = await get(userRef);
    if (snapshot.exists()) {
      const existing = snapshot.val();
      await set(userRef, { ...existing, ...data, id: uid });
    } else {
      await set(userRef, { ...data, id: uid });
    }
  } catch (e) {
    console.error("syncUserProfile failed:", e);
  }
};

export const getUserProfile = async (uid: string): Promise<User | null> => {
  if (!db) return null;
  try {
    const userRef = ref(db, `users/${uid}`);
    const snapshot = await get(userRef);
    return snapshot.exists() ? snapshot.val() : null;
  } catch (e) {
    console.error("getUserProfile failed:", e);
    return null;
  }
};

// --- Local Emergency Cache Helpers ---
const cacheProductsLocally = (products: Product[]) => {
  try {
    localStorage.setItem(
      LOCAL_BACKUP_KEY,
      JSON.stringify({ updatedAt: new Date().toISOString(), products })
    );
  } catch (e) {
    console.warn("Could not write local backup cache:", e);
  }
};

export const getLocalCachedProducts = (): Product[] => {
  try {
    const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed?.products) ? parsed.products : [];
    return list.filter((p: Product) => p && p.addedByAdmin === true);
  } catch {
    return [];
  }
};

const getLocalBackupHistory = (): CloudBackupSnapshot[] => {
  try {
    const raw = localStorage.getItem(LOCAL_SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveLocalBackupSnapshot = (snapshot: CloudBackupSnapshot) => {
  try {
    const existing = getLocalBackupHistory().filter((b) => b.id !== snapshot.id);
    const updated = [snapshot, ...existing].slice(0, 15);
    localStorage.setItem(LOCAL_SNAPSHOTS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("Could not save local snapshot history:", e);
  }
};

const deleteLocalBackupSnapshot = (snapshotId: string) => {
  try {
    const updated = getLocalBackupHistory().filter((b) => b.id !== snapshotId);
    localStorage.setItem(LOCAL_SNAPSHOTS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("Could not delete local snapshot:", e);
  }
};

const getLocalLogs = (): InventoryLog[] => {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const appendLocalLog = (log: InventoryLog) => {
  try {
    const updated = [log, ...getLocalLogs()].slice(0, 50);
    localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("Could not save local inventory log:", e);
  }
};

const extractAdminProducts = (data: Record<string, any>): Product[] => {
  return Object.entries(data)
    .map(([id, val]: [string, any]) => ({
      ...val,
      id: val?.id || id,
    }))
    .filter((p: Product) => p && p.addedByAdmin === true) as Product[];
};

const extractAdminProductMap = (data: Record<string, any>): Record<string, Product> => {
  const map: Record<string, Product> = {};
  for (const p of extractAdminProducts(data)) {
    map[p.id] = p;
  }
  return map;
};

// --- Admin-Only Product Catalog & Real-Time Inventory ---
export const fetchAllProducts = async (): Promise<Product[]> => {
  if (!db) return getLocalCachedProducts();
  try {
    const productsRef = ref(db, CATALOG_NODE);
    const snapshot = await get(productsRef);
    if (!snapshot.exists()) {
      cacheProductsLocally([]);
      return [];
    }
    const list = extractAdminProducts(snapshot.val());
    cacheProductsLocally(list);
    return list;
  } catch (e) {
    console.warn("fetchAllProducts fallback to local cache:", e);
    return getLocalCachedProducts();
  }
};

export const listenToProducts = (callback: (products: Product[]) => void) => {
  if (!db) {
    callback(getLocalCachedProducts());
    return () => {};
  }
  try {
    const productsRef = ref(db, CATALOG_NODE);
    return onValue(
      productsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const productsList = extractAdminProducts(snapshot.val());
          cacheProductsLocally(productsList);
          callback(productsList);
        } else {
          cacheProductsLocally([]);
          callback([]);
        }
      },
      (error) => {
        console.warn("Product stream fallback to local cache:", error?.message || error);
        callback(getLocalCachedProducts());
      }
    );
  } catch (e) {
    console.warn("Product stream setup failed:", e);
    callback(getLocalCachedProducts());
    return () => {};
  }
};

// --- Inventory Audit Logging ---
export const logInventoryAction = async (
  entry: Omit<InventoryLog, "id" | "timestamp">
) => {
  const fullLog: InventoryLog = {
    ...entry,
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  appendLocalLog(fullLog);
  if (!db) return;

  const uid = auth.currentUser?.uid;
  if (uid) {
    try {
      await set(ref(db, `users/${uid}/inventory_logs/${fullLog.id}`), fullLog);
    } catch {
      // ignore if user path unavailable
    }
  }
  try {
    await set(ref(db, `inventory_logs/${fullLog.id}`), fullLog);
  } catch {
    // top-level inventory_logs may require updated rules.json deployment
  }
};

export const fetchInventoryLogs = async (): Promise<InventoryLog[]> => {
  const merged = new Map<string, InventoryLog>();
  for (const local of getLocalLogs()) {
    merged.set(local.id, local);
  }

  if (db) {
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        const userLogsSnap = await get(ref(db, `users/${uid}/inventory_logs`));
        if (userLogsSnap.exists()) {
          for (const log of Object.values(userLogsSnap.val()) as InventoryLog[]) {
            merged.set(log.id, log);
          }
        }
      } catch {
        // ignore
      }
    }

    try {
      const logsSnap = await get(ref(db, "inventory_logs"));
      if (logsSnap.exists()) {
        for (const log of Object.values(logsSnap.val()) as InventoryLog[]) {
          merged.set(log.id, log);
        }
      }
    } catch {
      // top-level inventory_logs may require updated rules.json deployment
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
};

// --- Cloud Backup & Disaster Recovery ---
export const createCloudBackupSnapshot = async (
  note: string = "Manual Cloud Snapshot",
  adminEmail: string = auth.currentUser?.email || "admin",
  saveToHistory: boolean = true
): Promise<CloudBackupSnapshot | null> => {
  try {
    let rawProducts: Record<string, Product> = {};
    let shippingRates: Record<string, number> = {};

    if (db) {
      try {
        const productsSnap = await get(ref(db, CATALOG_NODE));
        if (productsSnap.exists()) {
          rawProducts = extractAdminProductMap(productsSnap.val());
        }
      } catch {
        for (const p of getLocalCachedProducts()) {
          rawProducts[p.id] = p;
        }
      }

      try {
        const ratesSnap = await get(ref(db, "shipping_rates"));
        if (ratesSnap.exists()) {
          shippingRates = ratesSnap.val();
        }
      } catch {
        // ignore
      }
    } else {
      for (const p of getLocalCachedProducts()) {
        rawProducts[p.id] = p;
      }
    }

    const productList = Object.values(rawProducts);
    const totalStockUnits = productList.reduce(
      (sum, p) => sum + (Number(p.stock) || 0),
      0
    );

    const snapshotId = `bk_${Date.now()}`;
    const snapshot: CloudBackupSnapshot = {
      id: snapshotId,
      createdAt: new Date().toISOString(),
      createdBy: adminEmail,
      note,
      productCount: productList.length,
      totalStockUnits,
      products: rawProducts,
      shippingRates,
    };

    // Always store locally for instant recovery
    cacheProductsLocally(productList);
    if (saveToHistory) {
      saveLocalBackupSnapshot(snapshot);
    }

    if (db) {
      const uid = auth.currentUser?.uid;
      // Store under authenticated admin user node (permitted under standard users/$uid rules)
      if (uid) {
        try {
          await set(ref(db, `users/${uid}/cloud_backups/latest`), snapshot);
          if (saveToHistory) {
            await set(ref(db, `users/${uid}/cloud_backups/snapshots/${snapshotId}`), snapshot);
          }
        } catch (e) {
          console.warn("User-scoped cloud backup write failed:", e);
        }
      }

      // Also write to global cloud_backups node (succeeds when rules.json is deployed)
      try {
        await set(ref(db, "cloud_backups/latest"), snapshot);
        if (saveToHistory) {
          await set(ref(db, `cloud_backups/snapshots/${snapshotId}`), snapshot);
        }
      } catch {
        // Silent fallback when global cloud_backups rule is not deployed yet
      }
    }

    // Mirror to secondary Supabase cloud (best effort)
    await mirrorBackupToSupabase(snapshot);

    if (saveToHistory) {
      await logInventoryAction({
        action: "backup",
        details: `Created cloud backup "${note}" (${productList.length} products, ${totalStockUnits} units)`,
        adminEmail,
      });
    }

    return snapshot;
  } catch (e) {
    console.error("createCloudBackupSnapshot failed:", e);
    return null;
  }
};

export const fetchCloudBackups = async (): Promise<CloudBackupSnapshot[]> => {
  const merged = new Map<string, CloudBackupSnapshot>();
  for (const local of getLocalBackupHistory()) {
    merged.set(local.id, local);
  }

  if (db) {
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        const userSnap = await get(ref(db, `users/${uid}/cloud_backups/snapshots`));
        if (userSnap.exists()) {
          for (const bk of Object.values(userSnap.val()) as CloudBackupSnapshot[]) {
            merged.set(bk.id, bk);
          }
        }
      } catch {
        // ignore
      }
    }

    try {
      const snap = await get(ref(db, "cloud_backups/snapshots"));
      if (snap.exists()) {
        for (const bk of Object.values(snap.val()) as CloudBackupSnapshot[]) {
          merged.set(bk.id, bk);
        }
      }
    } catch {
      // global cloud_backups node requires rules.json deployment
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

export const fetchLatestCloudBackup = async (): Promise<CloudBackupSnapshot | null> => {
  if (db) {
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        const userSnap = await get(ref(db, `users/${uid}/cloud_backups/latest`));
        if (userSnap.exists()) return userSnap.val() as CloudBackupSnapshot;
      } catch {
        // ignore
      }
    }

    try {
      const snap = await get(ref(db, "cloud_backups/latest"));
      if (snap.exists()) return snap.val() as CloudBackupSnapshot;
    } catch {
      // global cloud_backups node requires rules.json deployment
    }
  }

  const localHistory = getLocalBackupHistory();
  return localHistory.length > 0 ? localHistory[0] : null;
};

const writeRestoredCatalog = async (productMap: Record<string, Product>) => {
  if (!db) return;
  try {
    await set(ref(db, CATALOG_NODE), productMap);
  } catch {
    // Fallback if RTDB rules only allow child-level writes under $productId
    const existingSnap = await get(ref(db, CATALOG_NODE));
    if (existingSnap.exists()) {
      const existing = extractAdminProducts(existingSnap.val());
      for (const oldProd of existing) {
        if (!productMap[oldProd.id]) {
          await remove(ref(db, `${CATALOG_NODE}/${oldProd.id}`));
        }
      }
    }
    for (const [id, prod] of Object.entries(productMap)) {
      await set(ref(db, `${CATALOG_NODE}/${id}`), prod);
    }
  }
};

export const restoreFromCloudBackup = async (
  snapshot: CloudBackupSnapshot,
  adminEmail: string = auth.currentUser?.email || "admin"
): Promise<boolean> => {
  if (!db) return false;
  try {
    const uid = auth.currentUser?.uid || "admin";
    const normalizedMap: Record<string, Product> = {};
    for (const [id, prod] of Object.entries(snapshot.products || {})) {
      normalizedMap[id] = {
        ...prod,
        id: prod.id || id,
        addedByAdmin: true,
        ...(uid ? { sellerId: uid } : {}),
      } as Product;
    }

    await writeRestoredCatalog(normalizedMap);

    if (snapshot.shippingRates && Object.keys(snapshot.shippingRates).length > 0) {
      try {
        await set(ref(db, "shipping_rates"), snapshot.shippingRates);
      } catch {
        // ignore shipping rate write error
      }
    }
    const restoredList = Object.values(normalizedMap);
    cacheProductsLocally(restoredList);
    await logInventoryAction({
      action: "restore",
      details: `Restored inventory from snapshot ${snapshot.id} (${snapshot.productCount} products)`,
      adminEmail,
    });
    return true;
  } catch (e) {
    console.error("restoreFromCloudBackup failed:", e);
    return false;
  }
};

export const restoreFromBackupPayload = async (
  products: Product[],
  shippingRates?: Record<string, number>,
  adminEmail: string = auth.currentUser?.email || "admin"
): Promise<boolean> => {
  if (!db) return false;
  try {
    const uid = auth.currentUser?.uid || "admin";
    const productMap: Record<string, Product> = {};
    for (const p of products) {
      const id = p.id || `prod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      productMap[id] = {
        ...p,
        id,
        addedByAdmin: true,
        updatedAt: new Date().toISOString(),
        ...(uid ? { sellerId: uid } : {}),
      } as Product;
    }

    await writeRestoredCatalog(productMap);

    if (shippingRates && Object.keys(shippingRates).length > 0) {
      try {
        await set(ref(db, "shipping_rates"), shippingRates);
      } catch {
        // ignore shipping rate write error
      }
    }
    cacheProductsLocally(Object.values(productMap));
    await createCloudBackupSnapshot("Post-Import Recovery Snapshot", adminEmail, true);
    await logInventoryAction({
      action: "restore",
      details: `Imported JSON backup (${products.length} products)`,
      adminEmail,
    });
    return true;
  } catch (e) {
    console.error("restoreFromBackupPayload failed:", e);
    return false;
  }
};

export const deleteCloudBackup = async (snapshotId: string): Promise<boolean> => {
  deleteLocalBackupSnapshot(snapshotId);
  if (!db) return true;
  const uid = auth.currentUser?.uid;
  if (uid) {
    try {
      await remove(ref(db, `users/${uid}/cloud_backups/snapshots/${snapshotId}`));
    } catch {
      // ignore
    }
  }
  try {
    await remove(ref(db, `cloud_backups/snapshots/${snapshotId}`));
  } catch {
    // ignore
  }
  return true;
};

// --- Admin Product CRUD (with automatic cloud backup & audit logs) ---
export const createAdminProduct = async (
  productData: Omit<Product, "id">
): Promise<Product | null> => {
  if (!db) return null;
  try {
    const adminEmail = auth.currentUser?.email || "admin";
    const uid = auth.currentUser?.uid || "admin";
    const productsRef = ref(db, CATALOG_NODE);
    const newProductRef = push(productsRef);
    const now = new Date().toISOString();
    const id = newProductRef.key || `nx_${Date.now()}`;
    const fullProduct: Product & { sellerId?: string } = {
      ...productData,
      id,
      sku: productData.sku || `NX-${id.slice(-6).toUpperCase()}`,
      addedByAdmin: true,
      sellerId: uid,
      createdAt: now,
      updatedAt: now,
    };
    await set(newProductRef, fullProduct);
    await logInventoryAction({
      action: "create",
      productId: id,
      productName: fullProduct.name,
      details: `Added "${fullProduct.name}" (${fullProduct.stock} units @ UGX ${Math.round(fullProduct.price).toLocaleString()})`,
      adminEmail,
    });
    await createCloudBackupSnapshot(`Auto-backup after adding ${fullProduct.name}`, adminEmail, false);
    return fullProduct;
  } catch (e) {
    console.error("createAdminProduct failed:", e);
    return null;
  }
};

export const updateAdminProduct = async (
  productId: string,
  data: Product
): Promise<boolean> => {
  if (!db) return false;
  try {
    const adminEmail = auth.currentUser?.email || "admin";
    const uid = auth.currentUser?.uid || "admin";
    const updatedProduct: Product & { sellerId?: string } = {
      ...data,
      id: productId,
      addedByAdmin: true,
      sellerId: uid,
      updatedAt: new Date().toISOString(),
    };
    await set(ref(db, `${CATALOG_NODE}/${productId}`), updatedProduct);
    await logInventoryAction({
      action: "update",
      productId,
      productName: updatedProduct.name,
      details: `Updated "${updatedProduct.name}" (Stock: ${updatedProduct.stock}, Price: UGX ${Math.round(updatedProduct.price).toLocaleString()})`,
      adminEmail,
    });
    await createCloudBackupSnapshot(`Auto-backup after updating ${updatedProduct.name}`, adminEmail, false);
    return true;
  } catch (e) {
    console.error("updateAdminProduct failed:", e);
    return false;
  }
};

export const deleteAdminProduct = async (
  productId: string,
  productName?: string
): Promise<boolean> => {
  if (!db) return false;
  try {
    const adminEmail = auth.currentUser?.email || "admin";
    await createCloudBackupSnapshot(
      `Pre-delete safety backup (${productName || productId})`,
      adminEmail,
      true
    );
    await remove(ref(db, `${CATALOG_NODE}/${productId}`));
    await logInventoryAction({
      action: "delete",
      productId,
      productName: productName || productId,
      details: `Removed product "${productName || productId}"`,
      adminEmail,
    });
    await createCloudBackupSnapshot(`Auto-backup after deleting ${productName || productId}`, adminEmail, false);
    return true;
  } catch (e) {
    console.error("deleteAdminProduct failed:", e);
    return false;
  }
};

export const deleteAllAdminProducts = async (): Promise<boolean> => {
  if (!db) return false;
  try {
    const adminEmail = auth.currentUser?.email || "admin";
    await createCloudBackupSnapshot("Pre-clear safety backup", adminEmail, true);
    const snap = await get(ref(db, CATALOG_NODE));
    if (snap.exists()) {
      for (const p of extractAdminProducts(snap.val())) {
        await remove(ref(db, `${CATALOG_NODE}/${p.id}`));
      }
    }
    cacheProductsLocally([]);
    await logInventoryAction({
      action: "delete",
      details: "Cleared all catalog products",
      adminEmail,
    });
    return true;
  } catch (e) {
    console.error("deleteAllAdminProducts failed:", e);
    return false;
  }
};

// --- Hot Promotion Cards Management ---
const cachePromotionsLocally = (promotions: PromotionCard[]) => {
  try {
    localStorage.setItem(LOCAL_PROMOTIONS_KEY, JSON.stringify(promotions));
  } catch {
    // Ignore storage quota
  }
};

export const getLocalCachedPromotions = (): PromotionCard[] => {
  try {
    const raw = localStorage.getItem(LOCAL_PROMOTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const listenToPromotions = (callback: (promotions: PromotionCard[]) => void) => {
  if (!db) {
    callback(getLocalCachedPromotions());
    return () => {};
  }
  try {
    const promosRef = ref(db, PROMOTIONS_NODE);
    return onValue(
      promosRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const list = Object.entries(snapshot.val() as Record<string, any>)
            .map(([id, val]) => ({ ...val, id: val?.id || id }) as PromotionCard)
            .filter((p) => p && p.title)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          cachePromotionsLocally(list);
          callback(list);
        } else {
          cachePromotionsLocally([]);
          callback([]);
        }
      },
      (error) => {
        console.warn("Promotions stream fallback:", error?.message || error);
        callback(getLocalCachedPromotions());
      }
    );
  } catch {
    callback(getLocalCachedPromotions());
    return () => {};
  }
};

export const createPromotionCard = async (
  promoData: Omit<PromotionCard, "id" | "createdAt">
): Promise<PromotionCard | null> => {
  if (!db) return null;
  try {
    const promosRef = ref(db, PROMOTIONS_NODE);
    const newRef = push(promosRef);
    const id = newRef.key || `promo_${Date.now()}`;
    const now = new Date().toISOString();
    const fullPromo: PromotionCard = {
      ...promoData,
      id,
      isPromotionRecord: true,
      createdAt: now,
      updatedAt: now,
    };
    await set(newRef, fullPromo);
    return fullPromo;
  } catch (e) {
    console.error("createPromotionCard failed:", e);
    return null;
  }
};

export const updatePromotionCard = async (
  promoId: string,
  promoData: PromotionCard
): Promise<boolean> => {
  if (!db) return false;
  try {
    await set(ref(db, `${PROMOTIONS_NODE}/${promoId}`), {
      ...promoData,
      id: promoId,
      isPromotionRecord: true,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (e) {
    console.error("updatePromotionCard failed:", e);
    return false;
  }
};

export const deletePromotionCard = async (promoId: string): Promise<boolean> => {
  if (!db) return false;
  try {
    await remove(ref(db, `${PROMOTIONS_NODE}/${promoId}`));
    return true;
  } catch (e) {
    console.error("deletePromotionCard failed:", e);
    return false;
  }
};

// --- Orders (Cash on Delivery & Direct Seller Contact) ---
export const createOrder = async (
  orderData: Omit<Order, "id" | "timestamp">
): Promise<Order | null> => {
  if (!db) return null;
  try {
    const ordersRef = ref(db, "orders");
    const newOrderRef = push(ordersRef);
    const fullOrder: Order = {
      ...orderData,
      id: newOrderRef.key || Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    await set(newOrderRef, fullOrder);

    // Best-effort inventory stock decrement on order placement
    for (const item of orderData.items) {
      try {
        const stockRef = ref(db, `${CATALOG_NODE}/${item.id}/stock`);
        const snap = await get(stockRef);
        if (snap.exists()) {
          const currentStock = Number(snap.val()) || 0;
          await set(stockRef, Math.max(0, currentStock - item.quantity));
        }
      } catch {
        // Guest orders may not have write access to catalog stock depending on deployed RTDB rules
      }
    }

    return fullOrder;
  } catch (e) {
    console.error("createOrder failed:", e);
    return null;
  }
};

export const fetchOrders = async (): Promise<Order[]> => {
  if (!db) return [];
  try {
    const ordersRef = ref(db, "orders");
    const snapshot = await get(ordersRef);
    if (!snapshot.exists()) return [];
    const list = Object.values(snapshot.val()) as Order[];
    return list.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch (e) {
    console.warn("fetchOrders unavailable:", e);
    return [];
  }
};

export const updateOrderStatus = async (
  orderId: string,
  status: Order["status"]
) => {
  if (!db) return false;
  try {
    const statusRef = ref(db, `orders/${orderId}/status`);
    await set(statusRef, status);
    return true;
  } catch (e) {
    console.error("updateOrderStatus failed:", e);
    return false;
  }
};

export const calculateAnalytics = async (
  products: Product[] = []
): Promise<AnalyticsData> => {
  try {
    const orders = await fetchOrders();
    const validOrders = orders.filter((o) => o.status !== "cancelled");
    const totalStockUnits = products.reduce(
      (sum, p) => sum + (Number(p.stock) || 0),
      0
    );
    const lowStockCount = products.filter((p) => (Number(p.stock) || 0) <= 5).length;

    return {
      totalRevenue: validOrders.reduce((sum, o) => sum + (o.total || 0), 0),
      totalProfit: validOrders.reduce((sum, o) => sum + (o.profit || 0), 0),
      activeOrders: validOrders.length,
      totalProducts: products.length,
      totalStockUnits,
      lowStockCount,
    };
  } catch {
    return {
      totalRevenue: 0,
      totalProfit: 0,
      activeOrders: 0,
      totalProducts: products.length,
      totalStockUnits: 0,
      lowStockCount: 0,
    };
  }
};

// --- Shipping Rates Management ---
export const fetchShippingRates = async (): Promise<Record<string, number>> => {
  if (!db) return {};
  try {
    const ratesRef = ref(db, "shipping_rates");
    const snapshot = await get(ratesRef);
    return snapshot.exists() ? snapshot.val() : {};
  } catch (e) {
    console.warn("fetchShippingRates unavailable:", e);
    return {};
  }
};

export const updateShippingRate = async (district: string, cost: number) => {
  if (!db) return false;
  try {
    const rateRef = ref(db, `shipping_rates/${district}`);
    await set(rateRef, cost);
    return true;
  } catch (e) {
    console.error("updateShippingRate failed:", e);
    return false;
  }
};

export const deleteShippingRate = async (district: string) => {
  if (!db) return false;
  try {
    const rateRef = ref(db, `shipping_rates/${district}`);
    await remove(ref(db, `shipping_rates/${district}`));
    return true;
  } catch (e) {
    console.error("deleteShippingRate failed:", e);
    return false;
  }
};

// --- Support Messaging ---
export const sendSupportMessage = async (
  messageData: Omit<SupportMessage, "id" | "timestamp" | "status">
) => {
  if (!db) return null;
  try {
    const messagesRef = ref(db, "support_messages");
    const newMessageRef = push(messagesRef);
    const fullMessage: SupportMessage = {
      ...messageData,
      id: newMessageRef.key || Date.now().toString(),
      timestamp: Date.now(),
      status: "unread",
    };
    await set(newMessageRef, fullMessage);
    return fullMessage;
  } catch (e) {
    console.error("sendSupportMessage failed:", e);
    return null;
  }
};

export const listenToSupportMessages = (
  callback: (messages: SupportMessage[]) => void
) => {
  if (!db) return () => {};
  const messagesRef = ref(db, "support_messages");
  return onValue(
    messagesRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const messages = Object.values(snapshot.val()) as SupportMessage[];
        callback(messages.sort((a, b) => a.timestamp - b.timestamp));
      } else {
        callback([]);
      }
    },
    (error) => {
      console.warn("Support messages stream unavailable:", error?.message || error);
      callback([]);
    }
  );
};

export const updateMessageStatus = async (
  messageId: string,
  status: SupportMessage["status"]
) => {
  if (!db) return false;
  try {
    const statusRef = ref(db, `support_messages/${messageId}/status`);
    await set(statusRef, status);
    return true;
  } catch (e) {
    console.error("updateMessageStatus failed:", e);
    return false;
  }
};
