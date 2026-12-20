import {initializeApp} from 'firebase/app'
import {getDatabase,connectDatabaseEmulator,goOffline,goOnline} from 'firebase/database'
export {ref,get,update,serverTimestamp,onValue} from 'firebase/database'
export {initializeApp,getDatabase}
let notify
const auth={currentUser:{uid:'demo'}}
export function getAuth(){return auth}
export function onAuthStateChanged(auth,fn){notify=fn;fn(auth.currentUser)}
export function signOut(auth){auth.currentUser=null;notify(null)}
export class GoogleAuthProvider{}
export function signInWithPopup(){throw Error('emulator')}
export function setup(db){
  const email=location.search.includes('denied')?'other@example.invalid':'test@example.invalid'
  connectDatabaseEmulator(db,'127.0.0.1',9194,{mockUserToken:{sub:'demo',email,email_verified:true,firebase:{sign_in_provider:'google.com'}}})
  window.disconnectTest=()=>goOffline(db)
  window.connectTest=()=>goOnline(db)
}
