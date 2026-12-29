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
7. Check it works: open `https://YOUR-ADDRESS.vercel.app/api/reflect` in your browser. You should see `"ok":true`, `"apiKeyConfigured":true` and `"quranLoaded":true`.
8. Send that address to Claude in the project thread. It isn't secret.

### Set a monthly spend limit

1. Open [platform.claude.com/spending/spend-limits](https://platform.claude.com/spending/spend-limits) and sign in.
2. Next to **Monthly spend limit**, click **Set limit** (or **Adjust limit**).
3. Type an amount, for example `10`, and save. Each photo costs roughly a few cents.

### Turn on the full daily photo limit (free)

The server allows 20 photos a day per person and 100 a day in total. To count reliably it needs a small free database.

1. Open [vercel.com/marketplace/upstash/upstash-kv](https://vercel.com/marketplace/upstash/upstash-kv) and click **Install**.
2. Choose **Create New Upstash Account**, pick **Redis**, and pick the **Free** plan. Stop if it asks for a card.
3. Connect it to your QuranLens server project. If it offers a custom prefix, leave it as it is.
4. In that project, open **Deployments**, click the **...** next to the top one, and choose **Redeploy**.
5. Open `https://YOUR-ADDRESS.vercel.app/api/reflect`. It should show `"usageLimit":"shared"`.

## Part 2: Create the app on Expo

1. Go to [expo.dev](https://expo.dev) and log in.
2. Click **Create a project**. Name it `quran-lens` and click **Create**.
3. On the project page, copy the **ID** (a long code like `1a2b3c4d-...`). Send it and your Expo **username** to Claude in the project thread. Neither is secret.

Claude will then add the server address and project ID to the code. Wait for Claude to say it's ready before Part 3.

## Part 3: Build and install

1. On your Expo project page, open **Project settings > GitHub**, click **Connect**, and choose the **QuranLens** repository.
2. Go to **Builds** and click **Build from GitHub** (or **Create a build**).
3. Choose platform **Android**, branch **main**, build profile **preview**, then start the build.
4. Wait about 10 to 20 minutes. Free builds sometimes wait in a queue first.
5. When it finishes, open the build page **on your phone** (or scan its QR code with your phone camera) and tap **Install**.
6. Android may say it blocks apps from unknown sources. Tap **Settings**, allow your browser to install apps, then go back and install.
7. Open **QuranLens**, tap **Take a photo**, allow the camera, point at something, and tap **Go**.

To get a newer version later, repeat Part 3 and install over the old one.
