package com.sensotech.otg;
public final class UploadGateTest {
 private static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);}
 public static void main(String[] args){
  UploadGate g=new UploadGate();long a=g.epoch();
  check(!g.enable(),"Cannot enable without fresh verified data");
  g.verify(true);check(!g.isVerified(),"Cannot verify without valid sample");
  g.markReading(a,true);g.verify(true);check(g.enable()&&g.canSend(a),"Verified fresh data uploads");
  g.markReading(a,false);check(g.isEnabled()&&g.isVerified()&&!g.canSend(a),"Transient error pauses, not disarms");
  g.markReading(a,true);check(g.canSend(a),"Same attached device resumes on fresh data");
  g.disable();check(!g.canSend(a)&&g.isVerified(),"Manual disable stops upload");
  check(g.enable(),"Explicit re-enable works");
  g.invalidate();long b=g.epoch();
  check(!g.isEnabled()&&!g.isVerified()&&!g.isFresh(),"Detach or stop clears approval");
  check(!g.markReading(a,true)&&!g.canSend(a),"Stale attachment cannot upload");
  g.markReading(b,true);check(!g.enable(),"Reconnected sensor requires verification");
  g.verify(true);check(g.enable()&&g.canSend(b),"New attachment after verification uploads");
  g.verify(false);check(!g.isEnabled()&&!g.canSend(b),"Unverify disables uploads");
  System.out.println("UploadGate: all regression assertions passed");
 }
}
