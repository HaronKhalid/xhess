"""python theme_build.py <set> <pieces>: sculpts pieces and saves them as .npz meshes in out/sculpt."""
import sys, os, time, numpy as np; import themed
st, ks = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'kqrbnp'; os.makedirs('out/sculpt', exist_ok=True)
for k in ks:
    t = time.time(); v, f, m, names = themed.THEMES[st][k]().mesh(); np.savez(f'out/sculpt/{st}_{k}.npz', v=v.astype('f4'), f=f.astype('i4'), m=m, names=names); print(st, k, len(v), 'top %.1f x %.1f..%.1f' % (v[:, 2].max(), v[:, 0].min(), v[:, 0].max()), '%.1fs' % (time.time() - t), flush=True)
