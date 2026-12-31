package lk.formflow.googlelogin

import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Opens Android's own Google account picker and returns the ID token. Nothing is stored here. */
class GoogleLoginModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoogleLogin")

    AsyncFunction("signIn") Coroutine { webClientId: String ->
      val activity = appContext.currentActivity ?: throw CodedException("NO_ACTIVITY", "The app is not in front", null)
      val request = GetCredentialRequest.Builder()
        .addCredentialOption(GetSignInWithGoogleOption.Builder(webClientId).build())
        .build()
      try {
        val credential = CredentialManager.create(activity).getCredential(activity, request).credential
        if (credential is CustomCredential && credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
          return@Coroutine GoogleIdTokenCredential.createFrom(credential.data).idToken
        }
        throw CodedException("GOOGLE_FAILED", "Unexpected kind of credential", null)
      } catch (e: GetCredentialCancellationException) {
        throw CodedException("CANCELLED", e.message ?: "Closed", e)
      } catch (e: NoCredentialException) {
        throw CodedException("NO_GOOGLE_ACCOUNT", e.message ?: "No account", e)
      } catch (e: GetCredentialException) {
        throw CodedException("GOOGLE_FAILED", "${e.type}: ${e.message}", e)
      }
    }
  }
}
