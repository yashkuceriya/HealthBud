# healthbud-signals-tongue

Extracts tongue body LAB color, coating proxies (LBP texture + coverage), and simple shape metrics from a smartphone image.

**Segmentation:** HSV color mask + morphological cleanup. For production, swap in U2Net / TOM distilled weights (see BrainLift v2).

```bash
pip install -e .
```

```python
from healthbud_signals_tongue import extract_tongue_features
from pathlib import Path
out = extract_tongue_features(Path("tongue.jpg"))
```
