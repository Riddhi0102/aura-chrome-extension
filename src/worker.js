import { pipeline, env } from "@xenova/transformers";

// Configure environment for web workers
env.allowLocalModels = false;
env.useBrowserCache = true;
env.allowRemoteModels = true;
env.backends.onnx.wasm.numThreads = 1;

let summarizer = null;
let modelLoading = false;

self.onmessage = async (e) => {
  const { text } = e.data;

  if (!text) {
    self.postMessage({ error: "No text provided" });
    return;
  }

  try {
    // Truncate text to avoid token limits
    const truncatedText = text.substring(0, 1024);

    // Load model if not already loaded
    if (!summarizer && !modelLoading) {
      modelLoading = true;

      try {
        summarizer = await pipeline(
          "summarization",
          "Xenova/distilbart-cnn-6-6",
          { quantized: true }
        );
      } catch (loadError) {
        console.error("Model loading error:", loadError);
        self.postMessage({ summary: "⚠️ Model unavailable. Check network." });
        modelLoading = false;
        return;
      }
    }

    // Wait if model is still loading
    while (modelLoading) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    if (summarizer) {
      console.log("Running summarization on", truncatedText.length, "chars");
      const result = await summarizer(truncatedText, {
        max_new_tokens: 100,
        min_new_tokens: 20,
      });

      const summary = result[0]?.summary_text || "Summary unavailable";
      console.log("Summary generated:", summary.substring(0, 50));
      self.postMessage({ summary });
    }
  } catch (err) {
    console.error("Worker error:", err);
    self.postMessage({ summary: `Error: ${err.message}` });
  }
};