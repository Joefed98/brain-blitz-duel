"""After the render: the lamps bloom, the corners fall away. python grade.py in.png out.webp [strength]"""
import sys, cv2, numpy as np
def grade(a, b, k=1.0, vig=.28, q=90):
    im = cv2.imread(a).astype(np.float32) / 255; h, w = im.shape[:2]; l = im.max(2, keepdims=True); hi = im * np.clip((l - .80) / .20, 0, 1) ** 1.5; s = w / 780 if w < h else w / 1920; B = np.zeros_like(im)
    for r, g in ((4, .34), (14, .26), (44, .20), (120, .13)): B += cv2.GaussianBlur(hi, (0, 0), r * s) * g
    im = 1 - (1 - im) * (1 - np.clip(B * k, 0, 1)); y, x = np.mgrid[0:h, 0:w]; d = np.hypot((x / w - .5) * 1.1, (y / h - .5) * 1.0); im *= (1 - vig * np.clip((d - .30) / .45, 0, 1) ** 1.6)[..., None]; im = np.clip(im, 0, 1); im = im + .10 * (im * im * (3 - 2 * im) - im); g = im.mean(2, keepdims=True); im = np.clip(g + (im - g) * 1.12, 0, 1); cv2.imwrite(b, (im * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
if __name__ == "__main__": grade(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.0)
