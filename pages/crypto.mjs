const api=crypto.subtle
const text=new TextEncoder()
export const encode=value=>btoa(Array.from(new Uint8Array(value),x=>String.fromCharCode(x)).join(''))
export const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0))
export async function privateBytes(password,salt){
 const raw=await api.importKey('raw',text.encode(password),'PBKDF2',false,['deriveBits'])
 const seed=await api.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,256)
 // RFC 8410 PKCS#8 prefix for a 32-byte X25519 private key.
 const bytes=new Uint8Array(48)
 bytes.set([48,46,2,1,0,48,5,6,3,43,101,110,4,34,4,32])
 bytes.set(new Uint8Array(seed),16)
 return bytes
}
export async function loginKey(password,salt){
 return api.importKey('pkcs8',await privateBytes(password,decode(salt)),'X25519',false,['deriveKey'])
}
async function shared(priv,raw){
 const pub=await api.importKey('raw',decode(raw),'X25519',false,[])
 return api.deriveKey({name:'X25519',public:pub},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function sealFeed(config,value){
 const pair=await api.generateKey('X25519',true,['deriveKey'])
 const key=await shared(pair.privateKey,config.publicKey)
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await api.encrypt({name:'AES-GCM',iv},key,text.encode(JSON.stringify(value)))
 return {ephemeral:encode(await api.exportKey('raw',pair.publicKey)),iv:encode(iv),data:encode(data)}
}
export async function openFeed(priv,envelope){
 const key=await shared(priv,envelope.ephemeral)
 const data=await api.decrypt({name:'AES-GCM',iv:decode(envelope.iv)},key,decode(envelope.data))
 return JSON.parse(new TextDecoder().decode(data))
}
