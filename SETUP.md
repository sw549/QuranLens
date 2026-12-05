# Getting QuranLens onto your Android phone

No coding and nothing to install on your computer. Everything is done in a web browser.

## Part 1: Put the server online (Vercel, free)

The server is what keeps your Anthropic API key safe.

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Under **Import Git Repository**, find **QuranLens** and click **Import**. (If it isn't listed, click **Adjust GitHub App Permissions** and allow access to the QuranLens repo.)
3. Next to **Root Directory**, click **Edit**, choose the **backend** folder, and click **Continue**.
4. Open **Environment Variables** and add one:
   - Key: `ANTHROPIC_API_KEY`
   - Value: paste your Anthropic API key
5. Click **Deploy** and wait for the confetti.
6. Click **Continue to Dashboard**. Under **Domains** you'll see an address like `quranlens-abc.vercel.app`.
7. Check it works: open `https://YOUR-ADDRESS.vercel.app/api/reflect` in your browser. You should see `"ok":true` and `"apiKeyConfigured":true`.
8. Send that address to Claude in the project thread. It isn't secret.

Tip: in the Anthropic Console, under **Billing > Limits**, set a monthly spend limit (for example $10) so costs can never surprise you. Each photo costs roughly a few cents.

## Part 2: Create the app on Expo

1. Go to [expo.dev](https://expo.dev) and log in.
2. Click **Create a project**. Name it `quranlens` (exactly this, lowercase) and click **Create**.
3. On the project page, copy the **ID** (a long code like `1a2b3c4d-...`). Send it and your Expo **username** to Claude in the project thread. Neither is secret.

Claude will then add the server address and project ID to the code. Wait for Claude to say it's ready before Part 3.

## Part 3: Build and install

1. On your Expo project page, open **Project settings > GitHub**, click **Connect**, and choose the **QuranLens** repository.
2. Go to **Builds** and click **Build from GitHub** (or **Create a build**).
3. Choose platform **Android**, branch **main**, build profile **preview**, then start the build.
4. Wait about 10 to 20 minutes. Free builds sometimes wait in a queue first.
5. When it finishes, open the build page **on your phone** (or scan its QR code with your phone camera) and tap **Install**.
6. Android may say it blocks apps from unknown sources. Tap **Settings**, allow your browser to install apps, then go back and install.
7. Open **QuranLens**, allow the camera, point at something, and tap **Go**.

To get a newer version later, repeat Part 3 and install over the old one.
