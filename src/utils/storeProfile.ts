export interface StoreProfile { displayName:string; phone:string; address:string }
export function readStoreProfile(id:number, fallback:string):StoreProfile {
  try {
    const saved=JSON.parse(localStorage.getItem('vendra:store-profile:'+id) || '{}');
    return {displayName:typeof saved.displayName==='string'?saved.displayName:fallback,
      phone:typeof saved.phone==='string'?saved.phone:'',address:typeof saved.address==='string'?saved.address:''};
  } catch {return {displayName:fallback,phone:'',address:''};}
}
export function saveStoreProfile(id:number, profile:StoreProfile) {
  localStorage.setItem('vendra:store-profile:'+id,JSON.stringify({
    displayName:profile.displayName.trim(),phone:profile.phone.trim(),address:profile.address.trim()
  }));
}
