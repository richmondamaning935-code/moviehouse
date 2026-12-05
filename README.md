# Moviehouse for Android + download website

GitHub builds the APK for you (free) and publishes a download page for everyone.

1. Create a **public** repository on github.com (for example `moviehouse`).
2. Upload this whole folder to it, including the hidden `.github` folder. With git:
   ```
   git init && git add . && git commit -m "Moviehouse"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/moviehouse.git
   git push -u origin main
   ```
3. In the repo go to **Settings → Pages → Source** and choose **GitHub Actions**.
4. Open the **Actions** tab. The first build takes about 8 minutes.
5. Your site is live at `https://YOUR-NAME.github.io/moviehouse/`. Share that link; it serves `moviehouse.apk`.

To release an update, change the code, push to `main`, and the site updates itself. `debug.keystore` keeps the signing key the same, so people can install new versions over old ones.

Build on your own PC instead: install Android Studio, then `npm install`, `npx cap sync android`, `npx cap open android`, and press Run.
