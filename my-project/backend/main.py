import os
import io
import torch
import torch.nn as nn
import numpy as np
from PIL import Image
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Brain Tumor Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = os.getenv("MODEL_PATH", "model/brain_tumor_cnn.pth")
model = None


class BrainTumorCNN(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 32, 3, padding=1)   # grayscale input
        self.conv2 = nn.Conv2d(32, 64, 3, padding=1)
        self.conv3 = nn.Conv2d(64, 128, 3, padding=1)
        self.pool = nn.MaxPool2d(2)
        self.relu = nn.ReLU()
        self.fc1 = nn.Linear(128 * 28 * 28, 256)
        self.fc2 = nn.Linear(256, 4)               # 4-class output
        self.dropout = nn.Dropout(0.5)

    def forward(self, x):
        x = self.pool(self.relu(self.conv1(x)))
        x = self.pool(self.relu(self.conv2(x)))
        x = self.pool(self.relu(self.conv3(x)))
        x = x.view(x.size(0), -1)
        x = self.dropout(self.relu(self.fc1(x)))
        return self.fc2(x)


@app.on_event("startup")
def load_model():
    global model
    print(f"[DEBUG] MODEL_PATH: {MODEL_PATH}")
    print(f"[DEBUG] File exists: {os.path.exists(MODEL_PATH)}")
    print(f"[DEBUG] Current directory: {os.getcwd()}")
    print(f"[DEBUG] Files in /app: {os.listdir('/app')}")
    if os.path.exists('/app/model'):
        print(f"[DEBUG] Files in /app/model: {os.listdir('/app/model')}")
    
    if os.path.exists(MODEL_PATH):
        print(f"[DEBUG] Loading model from {MODEL_PATH}")
        checkpoint = torch.load(MODEL_PATH, map_location="cpu")
        # Handle both full model saves and state_dict saves
        if isinstance(checkpoint, dict) and not isinstance(checkpoint, nn.Module):
            net = BrainTumorCNN()
            net.load_state_dict(checkpoint)
            model = net
        else:
            model = checkpoint
        model.eval()
        print("[DEBUG] Model loaded successfully!")
    else:
        print(f"[DEBUG] Model file not found at {MODEL_PATH}")

CLASSES = ["glioma", "meningioma", "no_tumor", "pituitary"]

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    contents = await file.read()
    image = Image.open(io.BytesIO(contents)).convert("L").resize((224, 224))  # grayscale
    tensor = torch.tensor(np.array(image) / 255.0, dtype=torch.float32).unsqueeze(0).unsqueeze(0)
    with torch.no_grad():
        output = model(tensor)
        probs = torch.softmax(output, dim=1)[0]
        pred_idx = probs.argmax().item()
    return {
        "prediction": CLASSES[pred_idx],
        "tumor_detected": CLASSES[pred_idx] != "no_tumor",
        "confidence": round(probs[pred_idx].item(), 4),
        "probabilities": {c: round(probs[i].item(), 4) for i, c in enumerate(CLASSES)},
    }
