// indexedDB_sync placeholder


// Firestore sync: attempt to push pending items into users/{uid} arrays
async function syncPendingToFirestore() {
  try {
    if (!navigator.onLine) return;
    const pending = await window.qsdb.getAllPending();
    if (!pending || pending.length === 0) return;
    const fb = (window.__QS_FIREBASE && window.__QS_FIREBASE.db) ? window.__QS_FIREBASE.db : (window.firebase && window.firebase.firestore ? window.firebase.firestore() : null);
    const auth = (window.__QS_FIREBASE && window.__QS_FIREBASE.auth) ? window.__QS_FIREBASE.auth : (window.firebase && window.firebase.auth ? window.firebase.auth() : null);
    if (!fb || !auth) return;
    const user = auth.currentUser;
    if (!user || !user.uid) return;
    const userRef = fb.collection('users').doc(user.uid);
    for (const act of pending) {
      try {
        if (act.type === 'addSale') {
          const sale = act.item;
          if (fb && fb.FieldValue && fb.FieldValue.arrayUnion) {
            await userRef.update({ sales: fb.FieldValue.arrayUnion(sale) });
          } else if (typeof window.firebase !== 'undefined' && window.firebase.firestore && window.firebase.firestore.FieldValue && window.firebase.firestore.FieldValue.arrayUnion) {
            await userRef.update({ sales: window.firebase.firestore.FieldValue.arrayUnion(sale) });
          } else {
            const doc = await userRef.get();
            const data = doc.exists ? doc.data() : {};
            const arr = Array.isArray(data.sales) ? data.sales.slice() : [];
            if (!arr.find(s=>s.id===sale.id)) arr.push(sale);
            await userRef.set(Object.assign({}, data, { sales: arr }), { merge: true });
          }
        } else if (act.type === 'addProduct') {
          const prod = act.item;
          if (fb && fb.FieldValue && fb.FieldValue.arrayUnion) {
            await userRef.update({ products: fb.FieldValue.arrayUnion(prod) });
          } else if (typeof window.firebase !== 'undefined' && window.firebase.firestore && window.firebase.firestore.FieldValue && window.firebase.firestore.FieldValue.arrayUnion) {
            await userRef.update({ products: window.firebase.firestore.FieldValue.arrayUnion(prod) });
          } else {
            const doc = await userRef.get();
            const data = doc.exists ? doc.data() : {};
            const arr = Array.isArray(data.products) ? data.products.slice() : [];
            if (!arr.find(p=>p.id===prod.id)) arr.push(prod);
            await userRef.set(Object.assign({}, data, { products: arr }), { merge: true });
          }
        }
        await window.qsdb.clearPending(act.id);
      } catch(e){
        console.warn('syncPendingToFirestore item failed', e);
      }
    }
    document.dispatchEvent(new Event('qs:data:loaded'));
  } catch(e){ console.warn('syncPendingToFirestore failed', e); }
}
window.addEventListener('online', function(){ try{ syncPendingToFirestore(); }catch(e){} });

window.qsdb = window.qsdb || {}; window.qsdb.getAllSales = window.qsdb.getAllSales || async function(){ return []; };
