# Release builds shorten class names. Android finds Google's login provider by its full name, so these must stay as they are.
-keep class androidx.credentials.playservices.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
-keep class lk.formflow.googlelogin.** { *; }
