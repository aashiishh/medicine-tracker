# Capacitor ProGuard Rules
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep  class * extends com.getcapacitor.Plugin
-keep  class * extends com.getcapacitor.BridgeCallback
-keep  class * extends com.getcapacitor.JSObject
-keep public class * extends com.getcapacitor.annotation.CapacitorPlugin

# Cordova Plugins
-keep class org.apache.cordova.** { *; }
-keep public class * extends org.apache.cordova.CordovaPlugin

# Preserve line numbers for better crash reports
-keepattributes SourceFile,LineNumberTable
