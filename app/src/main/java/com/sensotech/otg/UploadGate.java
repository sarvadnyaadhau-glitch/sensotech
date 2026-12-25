package com.sensotech.otg;

/** In-memory approval for a single attached USB session and fixed register map. */
final class UploadGate {
 private long epoch;
 private boolean fresh, verified, enabled;
 synchronized long epoch(){return epoch;}
 synchronized boolean isFresh(){return fresh;}
 synchronized boolean isVerified(){return verified;}
 synchronized boolean isEnabled(){return enabled;}
 synchronized void invalidate(){epoch++;fresh=false;verified=false;enabled=false;}
 synchronized boolean markReading(long expected,boolean valid){
  if(epoch!=expected)return false;
  fresh=valid;return true;
 }
 synchronized void verify(boolean approved){
  if(!approved){verified=false;enabled=false;}
  else if(fresh)verified=true;
 }
 synchronized boolean enable(){
  if(!verified||!fresh)return false;
  enabled=true;return true;
 }
 synchronized void disable(){enabled=false;}
 synchronized boolean canSend(long expected){return epoch==expected&&fresh&&verified&&enabled;}
}
