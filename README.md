# Take Voice Studio

A Windows app for creating expressive voiceovers with Gemini text-to-speech. Paste a script, direct each scene, and export a WAV file for your video editor. You can redo a single line without regenerating the whole narration.

The editor runs in your browser on your PC. Speech generation requires internet access and a Gemini API key.

## What you can do

- Split a script into scenes by line or sentence. Review the emotion suggestions, which use punctuation and keywords.
- Choose from 30 built-in voices or enter an existing Google voice ID you have permission to use. The app does not create voice clones.
- Give the narrator an overall performance direction and set each scene's emotion, from curiosity and suspense to joy and relief.
- Preview a voice, reorder scenes, adjust the silence between takes, and play the combined narration.
- Export individual scenes or a full mix as 24 kHz, mono, 16-bit PCM WAV.

## Set up on Windows

1. Install [Node.js](https://nodejs.org/en/download) with the Windows installer. Use a recent LTS release that supports `--use-system-ca`. This project was tested with Node.js 26.14.0. Windows PowerShell is required to protect your saved key.
2. Download the [project ZIP](https://github.com/atulXdev/Voice-studio/archive/refs/heads/main.zip) and extract it, or clone the repository with Git.
3. Double-click **Start Voice Studio.cmd** in the project folder. Keep the terminal window open. If your browser doesn't open automatically, visit [Voice Studio](http://127.0.0.1:47827).

To clone and start from PowerShell instead, run these commands.

```powershell
git clone https://github.com/atulXdev/Voice-studio.git
cd Voice-studio
node --use-system-ca server.cjs
```

The server uses built-in Node.js modules. No `npm install` step is needed. Press **Ctrl+C** in the server terminal to stop it.

## Connect Gemini

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey). Check the project's billing status and [usage limits](https://aistudio.google.com/rate-limit) before generating speech.
2. In Voice Studio, select **Add API key**, paste the key, and select **Test key**. This requests Google's model list without generating speech. It does not verify remaining speech quota.
3. Select **Save key** and close the dialog. Use **Manage API key** later to test, replace, or remove the saved key.

**Usage costs:** Voice previews and generated takes use your Gemini API quota. Charges depend on your Google project and model. Check [Gemini pricing](https://aistudio.google.com/docs/pricing) before generating a full script.

## Make your first voiceover

Select **Load example** to try the five-scene claw machine story. Or select **Paste script**, turn off **Auto split sentences**, and paste one scene per line.

```text
Have you ever seen anyone win at a claw machine?
He had one coin left. But then…
The claw grabbed THREE toys!
Look at that smile!
Yeah. He's never getting that lucky again.
```

Try **Puck** with a natural pace and a 200 ms gap. For the five lines, try **Curious**, **Suspense**, **Excited**, **Joy**, and **Sarcastic**. Put acting instructions in **Performance direction** so they stay separate from the spoken words.

1. Select **Generate** on one scene and listen to the result.
2. Adjust the emotion and select **Regenerate** if needed. Changing global narrator settings marks all affected takes for regeneration.
3. Use the bottom **Generate** button to finish missing or changed scenes. Each scene uses one request. **Stop after take** lets the current request finish.
4. Play the mix and select **↓ WAV** in the bottom bar to download `take-mix.wav`. Use a scene's own WAV button for an individual take.

**Download audio before refreshing or closing the tab.** Audio is held in memory. The script and settings autosave in this browser's local storage.

## Privacy and key storage

The server listens on `127.0.0.1:47827`. It stores the key at `%LOCALAPPDATA%\TakeVoice\key.bin`, encrypted through Windows DPAPI for the current Windows user. Keep the server on a trusted PC and stop it when you're done. Removing a key from this app does not revoke it at Google.

Google receives the script text and performance directions for speech requests. Avoid submitting confidential scripts or sharing keys in screenshots, commits, or issues.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Windows cannot find `node` | Reopen PowerShell after installation and run `node --version`. |
| Port already in use | Open the existing [local editor](http://127.0.0.1:47827) or stop the earlier server before restarting. |
| Key test succeeds but generation fails | Confirm the selected model is available to your API project. Try one short scene with a built-in voice. |
| Google returns 403 or 429 | For 403, check key restrictions and permissions. For 429, check project limits before retrying. |
| Full mix download is disabled | Generate all nonempty scenes marked as missing or changed. |
