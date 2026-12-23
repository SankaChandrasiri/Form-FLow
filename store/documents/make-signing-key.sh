# Run in Google Cloud Shell (shell.cloud.google.com). Makes FormFlow's Android upload key.
mkdir -p ~/formflow-key && cd ~/formflow-key
PASS=$(head -c 64 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
keytool -genkeypair -keystore upload.keystore -storetype PKCS12 -alias upload -keyalg RSA -keysize 4096 -validity 10000 -storepass "$PASS" -keypass "$PASS" -dname "CN=FormFlow, O=FormFlow, C=LK"
base64 -w0 upload.keystore > KEYSTORE_BASE64.txt
printf 'KEYSTORE_PASSWORD = %s\nKEY_PASSWORD = %s\nKEY_ALIAS = upload\n' "$PASS" "$PASS" > KEY-INFO.txt
cloudshell download upload.keystore; cloudshell download KEYSTORE_BASE64.txt; cloudshell download KEY-INFO.txt
