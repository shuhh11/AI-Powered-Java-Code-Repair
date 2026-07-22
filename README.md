# FULL DEPLOYMENT TUTORIAL: HOW TO RUN AND USE THE LLM-BASED BUGFIX WEB INTERFACE

## 1. FINDING THE REPOSITORIES

- **GitHub Repository**: The source code for the Web Interface is stored securely on GitHub. You would find it at: https://github.com/nicolaskiszkurno/ortayli (private repo).
- **GitLab Repository**: The source code for the Web Interface is also stored on GitLab. You can find it at: https://gitlab.lrz.de/bpc-ss26/ortayli.git
- **Vercel Deployment**: The live frontend website is hosted on Vercel. Vercel automatically watches the GitHub repository and updates the live site whenever new code is pushed.

## 2. SETTING UP NGROK & HUGGINGFACE

To allow the Web Interface to talk to the Google Colab backend across the internet, you need a free **Ngrok** account. Furthermore, to download the Gemma base model weights in Colab, you need a **HuggingFace** account.

**Ngrok Setup:**
1. Go to https://ngrok.com and sign up for a free account.
2. Once logged in, open the left sidebar menu and click on "Your Authtoken" under the "Getting Started" section.
3. Copy the long token string displayed on that page and save it for later use.

**HuggingFace Setup:**
1. Go to https://huggingface.co and create a free account or log in.
2. Go to your Account Settings -> Access Tokens (or click https://huggingface.co/settings/tokens).
3. Create a new token (with "Read" access on your repos and public gated repos you can access) and save the generated token string for later use.

## 3.1. CONFIGURING GOOGLE COLAB SECRETS

You need to add your Ngrok and HuggingFace tokens to Google Colab securely so the code can read them without exposing them to the public.

1. Move the Deployment_GoogleColab.ipynb into a Google Drive folder, as well as the gemma-3-1b-lora-final folder.
2. On the left sidebar of Google Colab, click the **key icon** to open the "Secrets" panel.
3. Click "Add new secret".
4. In the **"Name"** field, type exactly: NGROK_TOKEN
5. In the **"Value"** field, paste your Ngrok token exactly as you copied it. Do not wrap it in quotation marks.
6. Click "Add new secret" again to create a second secret.
7. In the **"Name"** field, type exactly: HF_TOKEN
8. In the **"Value"** field, paste your HuggingFace token exactly as you copied it. Do not wrap it in quotation marks.

**CRITICAL STEP:** Make sure to toggle the **"Notebook access"** switch to **ON** next to both of your secrets. If this is off, the server will crash because it won't be able to authenticate.

## 3.2. ALTERNATIVE: RUNNING THE BACKEND LOCALLY

If you have a sufficiently powerful GPU (>=16GB VRAM) and CUDA properly installed, you can run the backend locally instead of using Google Colab. 

1. Navigate to the `python_notebooks` folder in this repository.
2. Create and activate a new Python virtual environment, then install the necessary dependencies by running: `pip install -r requirements.txt`
3. Open the `Deployment_Local.ipynb` notebook.
4. In the first cell, paste your `NGROK_TOKEN` and `HF_TOKEN` directly into the code.
5. Ensure the `model_dir` points to the `gemma-3-1b-lora-final` folder located in the root of this repository.
6. Run the cells sequentially to start the FastAPI server and Ngrok tunnel locally.

**NOTE:** Due to not having a powerful enough GPU to run the file, this method was not actually tested. It is included here for completeness. In theory, it should work exactly the same as the Google Colab alternative, except instead of loading the model from Google Drive, it loads the model from the root of the repository.

## 4. STARTING THE BACKEND SERVER

You need to run the specific cells in the Colab notebook to load the LLM and start the internet tunnel.

1. Run the initial setup cells to mount your Google Drive and install the required libraries (currently the first and third cells).
2. Run the authentication cell (currently cell 2) to log into HuggingFace and load the Ngrok token.
3. Run the cell that loads the trained machine learning model (gemma-3-1b-lora-final) and tokenizer into memory.
4. Finally, run the FastAPI server cell at the bottom. This cell pulls your NGROK_TOKEN and starts the server.
5. Look at the text output directly underneath the FastAPI server cell. It will print a line that says `SET VERCEL ENVIRONMENT VARIABLE TO: MODEL_API_URL = ...` followed by an Ngrok link. Copy this URL.

**IMPORTANT:** When you finish using the deployment, **INTERRUPT** the Colab cell running the server, otherwise it will consume all of the free compute usage from Google!

## 5. ACCESSING THE WEB INTERFACE

Now that the backend is running, you can open the frontend UI.

1. Go to your Vercel project URL to preview the deployment: https://ortayli.vercel.app
2. The moment you open the site, you will be blocked by a Secure Workspace lock screen.
3. In the password field, input the shared project password: *NGP_ortayli*
4. Press enter or click the arrow button to unlock the application.

## 6. CONNECTING THE FRONTEND TO THE BACKEND

Once you are inside the Web Interface dashboard, look at the top menu bar.

1. You will see an input box labeled **"BACKEND API"**.
2. Paste the **MODEL_API_URL** (the Ngrok link ending in `/v1` that you just copied from the Colab output) into this box.
3. Ensure the selected model is set to **custom-local-model**. The others will not be available.
4. The UI is now fully connected to your running Google Colab instance. You can paste your buggy Java code in the left editor and click **"Generate Patch"** to see the LLM fix it in real time.