"""Rebuild the small offline classifier using PyTorch, torchvision, OpenCV and NumPy."""
import base64
import random
from pathlib import Path
import cv2
import numpy as np
import torch
from torch import nn
from torchvision.datasets import MNIST

root = Path(__file__).resolve().parent
torch.manual_seed(42)
torch.set_num_threads(5)
random.seed(42)
device = 'mps' if torch.backends.mps.is_available() else 'cpu'


def center(img):
    x, y, w, h = cv2.boundingRect((img > 40).astype('uint8'))
    scale = 20 / max(w, h)
    w2, h2 = max(1, round(w * scale)), max(1, round(h * scale))
    small = cv2.resize(img[y:y+h, x:x+w], (w2, h2), interpolation=cv2.INTER_AREA)
    dx, dy = (28 - w2) // 2, (28 - h2) // 2
    result = np.zeros((28, 28), np.uint8)
    result[dy:dy+h2, dx:dx+w2] = small
    return result


def extra(label):
    img = np.zeros((96, 96), np.uint8)
    width = random.randint(5, 11)
    r = random.randint
    if label < 10:
        cv2.putText(img, str(label), (12, 80), random.choice([0, 2, 3, 4]),
                    3, 255, width, cv2.LINE_AA)
    else:
        def line(x1, y1, x2, y2):
            cv2.line(img, (x1, y1), (x2, y2), 255, width, cv2.LINE_AA)
        if label == 12:
            gap = r(10, 23)
            for y in [48-gap, 48+gap]:
                line(r(9, 20), y+r(-4, 4), r(73, 86), y+r(-4, 4))
        elif label == 13:
            for i in range(r(3, 9)):
                line(r(10, 85), r(10, 85), r(10, 85), r(10, 85))
        else:
            line(12, r(43, 53), 84, r(43, 53))
            if label == 10:
                x = r(37, 59)
                line(x+r(-6, 6), r(10, 25), x+r(-6, 6), r(73, 86))
    return center(img)


def data(train):
    ds = MNIST(root.parent / 'local-ai' / '.cache' / 'maya-digits', train=train, download=True)
    imgs = [center(x) for x in ds.data.numpy()]
    labels = ds.targets.tolist()
    if train:
        for i in range(24000):
            label = i % 10 if i < 6000 else 10 + i % 4
            imgs.append(extra(label))
            labels.append(label)
    return torch.tensor(np.stack(imgs), device=device).float()[:, None] / 255, torch.tensor(labels, device=device)


def augment(batch):
    n = len(batch)
    theta = torch.eye(2, 3, device=device).expand(n, 2, 3)
    theta = theta + torch.randn_like(theta) * torch.tensor([[.085, .1, .05], [.05, .085, .05]], device=device)
    grid = nn.functional.affine_grid(theta, batch.shape, align_corners=False)
    return nn.functional.grid_sample(batch, grid, align_corners=False)


def main():
    x,y = data(True)
    tx,ty = data(False)
    model = nn.Sequential(nn.Conv2d(1,12,5),nn.ReLU(),nn.MaxPool2d(2),
                          nn.Conv2d(12,24,5),nn.ReLU(),nn.MaxPool2d(2),nn.Flatten(),
                          nn.Linear(384,64),nn.ReLU(),nn.Linear(64,14)).to(device)
    optimizer = torch.optim.AdamW(model.parameters(),lr=.002)
    for epoch in range(10):
        if epoch==7:
            optimizer.param_groups[0]['lr']=.0006
        for indices in torch.randperm(len(x),device=device).split(512):
            optimizer.zero_grad()
            loss = nn.functional.cross_entropy(model(augment(x[indices])),y[indices])
            loss.backward()
            optimizer.step()
        with torch.no_grad():
            pred = torch.cat([model(batch).argmax(1) for batch in tx.split(512)])
            print(epoch+1,device,(pred==ty).float().mean().item(),flush=True)
    weights = np.concatenate([p.detach().cpu().numpy().reshape(-1) for p in model.parameters()]).astype('<f4')
    encoded = base64.b64encode(weights.tobytes()).decode()
    (root/'docs'/'cifre.js').write_text("const digitWeights='"+encoded+"'\n")


if __name__ == '__main__':
    main()
