/** Phase 5: discoverable catalog. Entries reflect implemented UI or database capabilities.
 * Classification is descriptive only; flags are not enforced yet. */
export type FeatureCategory='Sales'|'Inventory'|'Customers'|'Payments'|'Operations'|'Reports'|'Hardware'|'Administration';
export type FeatureEntry={key:string;label:string;category:FeatureCategory;kind:'core'|'optional';description:string;source:string;requires?:readonly string[]};
export const FEATURE_REGISTRY:readonly FeatureEntry[]=[
 {key:'pos_checkout',label:'Cash checkout',category:'Sales',kind:'core',description:'Atomic POS checkout and sale records',source:'src/main.tsx; checkout_cash RPC'},
 {key:'sales_history',label:'Sales history',category:'Sales',kind:'core',description:'Recorded transactions and sale lines',source:'src/main.tsx'},
 {key:'ice_sales',label:'Ice sales checkout',category:'Sales',kind:'core',description:'Ice sales by weight or pack',source:'src/IceTemples.tsx'},
 {key:'ice_returns',label:'Ice returns and voids',category:'Sales',kind:'core',description:'Controlled returns, voids and stock restoration',source:'src/IceSalesReports.tsx'},
 {key:'products',label:'Product catalog',category:'Inventory',kind:'core',description:'Products, prices and images',source:'src/main.tsx'},
 {key:'inventory',label:'Inventory management',category:'Inventory',kind:'core',description:'Stock counts and adjustments',source:'src/main.tsx'},
 {key:'ice_pack_inventory',label:'Ice pack inventory',category:'Inventory',kind:'core',description:'Pack-size inventory and adjustments',source:'src/IceTemples.tsx'},
 {key:'ice_customer_pricing',label:'Customer-specific ice pricing',category:'Customers',kind:'core',description:'Ice customer directory and negotiated price per kilogram',source:'src/IceTemples.tsx'},
 {key:'payment_integrity',label:'Payment record integrity',category:'Payments',kind:'core',description:'Recorded payments and consistent balances',source:'src/IceReceivables.tsx; database RPCs'},
 {key:'online_storefront',label:'Online storefront',category:'Sales',kind:'optional',description:'Public product catalog with tenant branding and explicit product publishing; online checkout not yet supported',source:'src/Storefront.tsx; src/StorefrontSettings.tsx'},
 {key:'expense_tracking',label:'Expense tracking',category:'Operations',kind:'optional',description:'Daily expenses and history',source:'src/IceExpenses.tsx'},
 {key:'receivables',label:'Unpaid sales & collections',category:'Payments',kind:'optional',description:'Outstanding balances, collections and payment history',source:'src/IceReceivables.tsx',requires:['payment_integrity']},
 {key:'advanced_analytics',label:'Advanced analytics',category:'Reports',kind:'optional',description:'Sales reporting and aggregated analytics',source:'src/SalesReports.tsx'},
 {key:'barcode_scanner',label:'Barcode scanner',category:'Hardware',kind:'optional',description:'Camera-based barcode scanning',source:'src/CameraBarcodeScanner.tsx'},
 {key:'production_tracking',label:'Ice production tracking',category:'Operations',kind:'optional',description:'Daily ice production and stock additions',source:'src/IceTemples.tsx',requires:['ice_pack_inventory']},
 {key:'ice_delivery_tracking',label:'Ice delivery tracking',category:'Operations',kind:'optional',description:'Delivery person recorded with ice sales',source:'src/IceSalesReports.tsx',requires:['ice_sales']},
 {key:'ice_stock_history',label:'Ice stock movement history',category:'Inventory',kind:'optional',description:'Ice pack movement and adjustment history',source:'src/IceTemples.tsx',requires:['ice_pack_inventory']},
 {key:'ice_sales_trends',label:'Ice daily sales trend',category:'Reports',kind:'optional',description:'Daily ice sales trend visualization',source:'src/IceSalesReports.tsx',requires:['ice_sales']},
 {key:'ice_production_comparison',label:'Ice production vs sales chart',category:'Reports',kind:'optional',description:'Production compared against sales',source:'src/IceSalesReports.tsx',requires:['production_tracking','ice_sales']},
 {key:'store_staff',label:'Store staff management',category:'Administration',kind:'core',description:'Store role assignments and staff access',source:'src/main.tsx'},
 {key:'store_isolation',label:'Store data isolation',category:'Administration',kind:'core',description:'Store membership and database RLS protection',source:'supabase/schema.sql'},
 {key:'subscriptions',label:'Subscription administration',category:'Administration',kind:'core',description:'Manual plans, payments and expiry reminders',source:'src/main.tsx'},
 {key:'platform_audit',label:'Platform audit dashboard',category:'Administration',kind:'core',description:'Super Admin cross-store audit overview',source:'src/PlatformAudit.tsx'}
];
export const FEATURE_CATEGORIES:readonly FeatureCategory[]=['Sales','Inventory','Customers','Payments','Operations','Reports','Hardware','Administration'];
