"""Models every 3D asset of the Cosmic promo in Blender and exports it to glTF.

    pip install bpy numpy pillow
    python blender/build.py      # models
    python blender/textures.py   # surface textures, written to src/home/tex
    node blender/pack.mjs        # packs everything into src/home/cosmic.glb

logo-trace.json holds the outline and strokes traced from the @cosmic.baku avatar.
"""
import json, math, os
import bpy, addon_utils
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
T = json.load(open(os.path.join(HERE, 'logo-trace.json')))
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('io_scene_gltf2')
SC = bpy.context.scene


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def material(name, color, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    m.use_backface_culling = False
    return m


WAX = material('wax', (0.012, 0.004, 0.31), 0.34, 0, 0.6)
SILVER = material('silver', (0.80, 0.81, 0.84), 0.24, 1)
PETAL = material('petal', (0.02, 0.008, 0.42), 0.55)
PAPER = material('paper', (0.74, 0.75, 0.79), 0.42)


def grid_mesh(name, V, nu, nv, wrap_u, mat, uv=None, shape=None):
    """V: (nu*nv,3), index = j*nu+i."""
    F = []
    for j in range(nv - 1):
        for i in range(nu if wrap_u else nu - 1):
            k = (i + 1) % nu
            F.append((j * nu + i, j * nu + k, (j + 1) * nu + k, (j + 1) * nu + i))
    return raw_mesh(name, V, F, mat, uv, shape)


def raw_mesh(name, V, F, mat, uv=None, shape=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in V], [], F)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    for i, c in enumerate([] if uv is None else uv if isinstance(uv, list) else [uv]):
        uv_layer(me, f'UV{i}', c)
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    SC.collection.objects.link(o)
    if shape is not None:
        o.shape_key_add(name='Basis')
        for key, S in shape.items():
            k = o.shape_key_add(name=key)
            k.data.foreach_set('co', np.asarray(S, dtype=np.float32).ravel())
            k.value = 0
    return o


def uv_layer(me, name, uv):
    layer = me.uv_layers.new(name=name)
    li = np.empty(len(me.loops), dtype=np.int32)
    me.loops.foreach_get('vertex_index', li)
    layer.data.foreach_set('uv', np.asarray(uv, dtype=np.float32)[li].ravel())


# ---------------------------------------------------------------- baked contact shading
SC.render.engine = 'CYCLES'
SC.cycles.device = 'CPU'
SC.cycles.samples = int(os.environ.get('SAMPLES', 256))  # SAMPLES=16 for a quick look
SC.world = bpy.data.worlds.new('world')
SC.render.bake.target = 'VERTEX_COLORS'


def bake_ao(o, reach, near=()):
    """How much open space every vertex of `o` sees within `reach`, with only `near` standing around it."""
    SC.world.light_settings.distance = reach
    hidden = [x for x in SC.objects if x is not o and x not in near]
    for x in hidden:
        x.hide_render = True
    a = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='AO')
    a = o.data.color_attributes['ao']
    c = np.empty(len(o.data.vertices) * 4, dtype=np.float32)
    a.data.foreach_get('color', c)
    o.data.color_attributes.remove(a)
    for x in hidden:
        x.hide_render = False
    return np.clip(c[::4], 0, 1)


def shell(P, depth, eu, ev):
    """Turns a (nv,nu,3) sheet into a leaf of real thickness with a rounded rim. eu/ev: 0 at the rim, 1 inside."""
    nv, nu, _ = P.shape
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
    n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
    e = np.minimum(eu[None, :], ev[:, None])
    off = n * (depth / 2 * np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)))[..., None]
    return np.vstack([(P + off).reshape(-1, 3), (P - off).reshape(-1, 3)[inner(nu, nv)]])


def inner(nu, nv):
    j, i = np.divmod(np.arange(nu * nv), nu)
    return (i > 0) & (i < nu - 1) & (j > 0) & (j < nv - 1)


def shell_faces(nu, nv, base=0):
    """Front grid, then the back grid that shares its rim."""
    top = np.arange(nu * nv).reshape(nv, nu)
    back = top.ravel().copy()
    m = inner(nu, nv)
    back[m] = nu * nv + np.arange(m.sum())
    back = back.reshape(nv, nu)
    q = lambda g: np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 4)
    return np.vstack([q(top), q(back)[:, ::-1]]) + base


def rimmed(n, d, lo=0.0, hi=1.0, both=True):
    """n samples of lo…hi with extra ones at the rim, and how far inside the rim each one is."""
    e = np.array([0, .12, .45, 1]) * d
    mid = np.linspace(e[-1] if both else 0, 1 - e[-1], n - (6 if both else 3))
    t = np.r_[e[:-1], mid, 1 - e[:-1][::-1]] if both else np.r_[mid, 1 - e[:-1][::-1]]
    return lo + (hi - lo) * t, np.clip((np.minimum(t, 1 - t) if both else 1 - t) / d, 0, 1)


# ---------------------------------------------------------------- wax seal
outline = np.array(T['outline'])
NA = 600
ang = np.arctan2(outline[:, 1], outline[:, 0])
rad = np.hypot(outline[:, 0], outline[:, 1])
o_ = np.argsort(ang)
A = np.linspace(-math.pi, math.pi, NA, endpoint=False)
R = np.interp(A, ang[o_], rad[o_], period=2 * math.pi)
f_ = np.fft.rfft(R)
R = np.fft.irfft(f_ * np.exp(-(np.arange(len(f_)) / 70) ** 4), NA)  # the trace is made of short straight lines
RING = 2 * 173 / 463


def ripple(x, y):
    return (0.010 * np.sin(3.1 * x + 1.7 * y + .6) * np.cos(2.3 * y - 1.1 * x)
            + 0.005 * np.sin(7.3 * x - 4.1 * y) * np.sin(5.2 * y + 2.0))


def seal_height(r, a, rmax):
    """Pressed disc inside the ring, fat rolled lip outside."""
    x, y = r * np.cos(a), r * np.sin(a)
    d = (r - RING) / np.maximum(rmax - RING, .02)
    disc = 0.100 + ripple(x, y) * .55
    lip = 0.100 + 0.125 * np.sqrt(np.clip(1 - (np.clip(d, 0, 1) * 2 - 1.05) ** 2, 0, 1)) + ripple(x * 1.6, y * 1.6) * 1.4
    h = disc + (lip - disc) * smooth(-.03, .30, d)
    return h * np.sqrt(np.clip(1 - np.clip((d - .55) / .45, 0, 1) ** 2.6, 0, 1))


def seal_z(x, y):
    r, a = np.hypot(x, y), np.arctan2(y, x)
    return seal_height(r, a, np.interp(a, A, R, period=2 * math.pi))


def spline(pts, closed, n):
    """Catmull-Rom, resampled by arc length."""
    P = np.array(pts, float)
    idx = lambda i: P[i % len(P)] if closed else P[min(max(i, 0), len(P) - 1)]
    segs = len(P) if closed else len(P) - 1
    out = []
    for i in range(segs):
        p0, p1, p2, p3 = idx(i - 1), idx(i), idx(i + 1), idx(i + 2)
        for t in np.linspace(0, 1, 12, endpoint=False):
            out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(P[0] if closed else P[-1])
    Q = np.array(out)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]
    t = np.linspace(0, d[-1], n, endpoint=not closed)
    return np.c_[np.interp(t, d, Q[:, 0]), np.interp(t, d, Q[:, 1])], d[-1]


def wax_relief(x, y):
    """The press leaves a soft bank of wax along every silver line, and the disc is never perfectly flat."""
    P, W = [], []
    for s in T['strokes']:
        closed = s.get('closed', False)
        _, L = spline(s['pts'], closed, 10)
        q, _ = spline(s['pts'], closed, int(L / .006))
        P.append(q), W.append(np.full(len(q), s['w'] / 2))
    P, W = np.vstack(P), np.concatenate(W)
    d = np.full(len(x), 9.0)
    for k in range(0, len(x), 4000):
        D = np.hypot(x[k:k + 4000, None] - P[None, :, 0], y[k:k + 4000, None] - P[None, :, 1]) - W[None]
        d[k:k + 4000] = D.min(1)
    d = np.clip(d, 0, None)
    bank = .013 * np.exp(-((d - .012) / .020) ** 2) - .010 * np.exp(-(d / .008) ** 2)
    soft = .0022 * np.sin(11 * x + 4 * np.sin(5 * y)) * np.sin(9 * y + 3 * np.sin(6 * x + 1)) + .0012 * np.sin(23 * x + 9 * y) * np.sin(19 * y - 12 * x)
    r, a = np.hypot(x, y), np.arctan2(y, x)
    return (bank + soft) * smooth(1, .93, r / np.interp(a, A, R, period=2 * math.pi))


fr = np.r_[np.linspace(.0008, .70, 84), np.linspace(.708, 1, 52)]
rows, blob, uv = [], [], []
for f in fr:
    ff = f if f < .7 else .7 + .3 * math.sin((f - .7) / .3 * math.pi / 2)
    r = R * ff
    rows.append(np.c_[r * np.cos(A), r * np.sin(A), seal_height(r, A, R)])
    rb = .62 * ff * (1 + .03 * np.sin(3 * A + 1) + .02 * np.sin(5 * A))
    blob.append(np.c_[rb * np.cos(A), rb * np.sin(A), np.full(NA, .40 * math.sqrt(max(0, 1 - ff ** 2.2)) ** 1.15)])
for f in np.linspace(1, .0008, 14)[1:]:
    rows.append(np.c_[R * f * np.cos(A), R * f * np.sin(A), -.028 * np.sin(np.full(NA, (1 - f) * 3)).clip(0, 1) - .004])
    blob.append(np.c_[.62 * f * np.cos(A), .62 * f * np.sin(A), np.full(NA, -.01)])
V = np.vstack(rows)
V[:NA * len(fr), 2] += wax_relief(V[:NA * len(fr), 0], V[:NA * len(fr), 1])
uv = np.c_[V[:, 0] / 2.4 + .5, V[:, 1] / 2.4 + .5]
seal = grid_mesh('seal_wax', V, NA, len(rows), True, WAX, uv, {'blob': np.vstack(blob)})


def ribbon_relief(s):
    """Silver inlay: a half-round bead following a traced stroke on the wax."""
    closed = s.get('closed', False)
    _, L = spline(s['pts'], closed, 10)
    P, _ = spline(s['pts'], closed, int(L / .0015))
    at = np.linspace(0, L, len(P), endpoint=not closed)
    end = 1e9 if closed else np.minimum(at, L - at)
    want = np.where(end < s['w'] * .6, .0018, .009) * np.ones(len(P))   # dense where a line is rounded off
    pick = np.unique(np.r_[0, np.searchsorted(np.cumsum(.0015 / want), np.arange(1, np.sum(.0015 / want))), len(P) - 1]).clip(0, len(P) - 1)
    P, at, n = P[pick], at[pick], len(pick)
    tan = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-9
    nor = np.c_[-tan[:, 1], tan[:, 0]]
    w = np.full(n, s['w'] / 2)
    t = at / L
    if s.get('taper'):
        w = w * np.clip(np.minimum(t, 1 - t) / .22, 0.02, 1) ** .7
    elif not closed:
        e = np.minimum(at, L - at)
        w = w * np.sqrt(np.clip(1 - (1 - np.clip(e / (s['w'] / 2), 0, 1)) ** 2, .02, 1))
    K = 17
    VV = []
    for k in range(K):
        th = math.pi * k / (K - 1)
        off = np.cos(th) * w
        X = P + nor * off[:, None]
        z = seal_z(P[:, 0], P[:, 1]) - .012 + np.sin(th) ** .8 * w * 1.05
        if k in (0, K - 1):
            z -= .03
        VV.append(np.c_[X, z])
    VV = np.vstack(VV)
    F = []
    for k in range(K - 1):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            F.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    F = [f[::-1] for f in F]
    return VV, F


VV, FF, base = [], [], 0
for s in T['strokes']:
    v, f = ribbon_relief(s)
    VV.append(v)
    FF += [tuple(i + base for i in q) for q in f]
    base += len(v)
inlay = raw_mesh('seal_inlay', np.vstack(VV), FF, SILVER)
ao = bake_ao(seal, .13, (inlay,)).reshape(-1, NA)
for row, r in zip(ao, np.hypot(V[::NA, 0], V[::NA, 1])):  # the grid is far denser at the centre, so even the grain out along the ring
    row[:] = np.fft.irfft(np.fft.rfft(row) * np.exp(-(np.arange(NA // 2 + 1) * .007 / max(r, .001)) ** 2), NA)
ao = np.clip(ao.ravel() / np.quantile(ao[:84], .8), 0, 1)
uv_layer(seal.data, 'ao', np.c_[ao, ao])
ao = bake_ao(inlay, .13, (seal,))
uv_layer(inlay.data, 'ao', np.c_[ao, ao])

# ---------------------------------------------------------------- rose
GOLD = math.radians(137.508)


def petal(i, n, opening, rs, u, v):
    """One petal as a patch swept along a profile curve. opening: 0 bud, 1 bloom."""
    t = i / (n - 1)                       # 0 heart, 1 outermost
    nu, nv = len(u), len(v)
    L = .74 + .50 * t ** .8
    if opening == 0:                      # nested layers inside one sphere: the planet
        rho = .10 + .90 * t ** .72
        th = np.radians(-90 + (90 + 34 + 14 * t) * v ** .95)
        rt = rho * math.cos(th[-1])
        zt = .985 * math.sqrt(1 - rt * rt)  # any unevenness here makes a layer poke through the next one
        r = np.maximum(rho * np.cos(th), .004) * (1 + .07 * t * smooth(.70, 1, v))  # lips stand off the layer below
        sn = (np.sin(th) + 1) / (math.sin(th[-1]) + 1)
        z = -1 + (zt + 1) * sn
    else:
        a0 = .95 + .45 * t
        lean = -.42 + 1.55 * t ** 1.15
        al = a0 + (lean - a0) * smooth(0, .55, v) + (.25 + 1.0 * t) * smooth(.62, 1, v)
        dv = np.diff(v)
        r0 = .015 + .05 * t
        r = r0 + L * np.r_[0, np.cumsum((np.sin(al)[1:] + np.sin(al)[:-1]) / 2 * dv)]
        z = L * np.r_[0, np.cumsum((np.cos(al)[1:] + np.cos(al)[:-1]) / 2 * dv)]
    half = (.30 + .42 * t ** .7) * (.30 + .95 * np.sin(np.clip(v * 1.12 + .12, 0, 1) * math.pi * .60))
    phi0 = i * GOLD
    twist = (1 - t) * .55 * v
    out = np.zeros((nv, nu, 3))
    for a, uu in enumerate(u):
        vv = v * (1 - .16 * abs(uu) ** 2.6)
        rr, zz = np.interp(vv, v, r), np.interp(vv, v, z)
        ww = np.interp(vv, v, half)
        dphi = np.minimum(ww / np.maximum(rr, .10), 2.0) if opening else 1.12 + .75 * (1 - t)
        ph = phi0 + uu * dphi + twist
        spiral = 1 + .055 * uu * (1.15 if opening == 0 else .8)      # one edge tucks under the next
        ruff = (.030 + .035 * t) * opening * smooth(.5, 1, vv) * np.sin(uu * 5.2 + rs[0] * 6)
        curl = opening * .05 * t * abs(uu) ** 2 * smooth(.5, 1, vv)
        rr = rr * spiral + curl
        out[:, a] = np.c_[rr * np.cos(ph), rr * np.sin(ph), zz + ruff - .03 * opening * t]
    return out


N = 30


def make_shade(name, nu=17, nv=15):
    """The same rose as bare sheets. Never seen: it only casts the soft shadows inside the bouquet."""
    rng = np.random.default_rng(7)
    u, v = np.linspace(-1, 1, nu), np.linspace(0, 1, nv)
    grid = np.arange(nu * nv).reshape(nv, nu)
    quads = np.stack([grid[:-1, :-1], grid[:-1, 1:], grid[1:, 1:], grid[1:, :-1]], -1).reshape(-1, 4)
    bud, bloom = [], []
    for i in range(N):
        rs = rng.random(3)
        bud.append((petal(i, N, 0, rs, u, v) * [1 + .010 * i, 1 + .010 * i, 1 + .004 * i]).reshape(-1, 3))
        bloom.append(petal(i, N, 1, rs, u, v).reshape(-1, 3))
    bud = np.vstack(bud)
    return raw_mesh(name, bud / np.hypot(bud[:, 0], bud[:, 1]).max(), np.vstack([quads + i * nu * nv for i in range(N)]).tolist(), PETAL,
                    None, {'bloom': np.vstack(bloom) * 1.15 - [0, 0, .55]})


def make_rose(name, nu, nv, rim, thick):
    """uv 0: along the petal, layer. uv 1: across, along (textures). uv 2: contact shading of the bud and of the bloom."""
    rng = np.random.default_rng(7)
    u, eu = rimmed(nu, rim, -1, 1)
    v, ev = rimmed(nv, rim, both=False)
    keep = inner(nu, nv)
    su, sv = np.tile(u * .5 + .5, nv), np.repeat(v, nu)
    su, sv = np.r_[su, su[keep]], np.r_[sv, sv[keep]]
    bud, bloom, F, UV, UV1, base = [], [], [], [], [], 0
    for i in range(N):
        rs = rng.random(3)
        k = 1 + .010 * i                      # keep the bud layers apart
        c = shell(petal(i, N, 0, rs, u, v) * [k, k, 1 + .004 * i], .007 * thick, eu, ev)
        bud.append(c)
        bloom.append(shell(petal(i, N, 1, rs, u, v), (.008 + .007 * i / (N - 1)) * thick, eu, ev))
        UV.append(np.c_[sv, np.full(len(c), i / (N - 1))])
        UV1.append(np.c_[su, sv])
        F.append(shell_faces(nu, nv, base))
        base += len(c)
    bud, bloom, F = np.vstack(bud), np.vstack(bloom), np.vstack(F).tolist()
    bud *= 1 / np.hypot(bud[:, 0], bud[:, 1]).max()
    bloom = bloom * 1.15 - [0, 0, .55]
    ao = []
    for shape in (bud, bloom):
        o = raw_mesh('tmp', shape, F, PETAL)
        ao.append(bake_ao(o, .55))
        bpy.data.objects.remove(o)
    print(name, len(bud), 'vertices', len(F) * 2, 'triangles')
    return raw_mesh(name, bud, F, PETAL, [np.vstack(UV), np.vstack(UV1), np.c_[ao[0], 1 - ao[1]]], {'bloom': bloom})


rose = make_rose('rose', 49, 37, .02, 1)        # fills the screen
rose_far = make_rose('rose_far', 25, 20, .035, 1.5)  # the bouquet, where a rose is a seventh of that size
rose_shade = make_shade('rose_shade')

# ---------------------------------------------------------------- orbit ring (flattened tube)
def lathe(name, prof, n, mat, sx=1, sy=1):
    a = np.linspace(0, 2 * math.pi, n, endpoint=False)
    V = np.vstack([np.c_[r * np.cos(a) * sx, r * np.sin(a) * sy, np.full(n, z)] for r, z in prof])
    return grid_mesh(name, V, n, len(prof), True, mat)


th = np.linspace(0, 2 * math.pi, 49)
orbit = lathe('orbit', [(1.55 + .075 * math.cos(q), .045 * math.sin(q)) for q in th], 480, SILVER)

# ---------------------------------------------------------------- stamp
def rounded(points, k=12):
    P = np.array(points, float)
    out = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1], P[i], P[i + 1]
        d = min(np.linalg.norm(b - a), np.linalg.norm(c - b)) * .42
        p, q = b + (a - b) / np.linalg.norm(a - b) * d, b + (c - b) / np.linalg.norm(c - b) * d
        out += [(1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q for t in np.linspace(0, 1, k)]
    return out + [P[-1]]


head = lathe('stamp_head', rounded([(.001, 0), (.76, 0), (.80, .05), (.80, .20), (.70, .27), (.30, .33), (.22, .46), (.24, .52), (.001, .53)]), 200, SILVER)
handle = lathe('stamp_handle', rounded([(.001, .52), (.20, .52), (.17, .70), (.24, 1.05), (.36, 1.45), (.37, 1.75), (.24, 1.98), (.001, 2.02)], 18), 200, WAX)

# ---------------------------------------------------------------- bouquet paper
def sheet(name, seed, spread, rot, lift):
    r_ = np.random.default_rng(seed)
    ph = r_.random(4) * 6.28
    nu, nv = 280, 96
    us, eu = rimmed(nu, .003, -1, 1)
    vs, ev = rimmed(nv, .005, both=False)
    u, v = np.meshgrid(us, vs)
    a = rot + u * spread * (.55 + .45 * smooth(0, .5, v))
    edge = 1 - .30 * np.abs(u) ** 1.7 + .03 * np.sin(u * 9 + ph[0])
    h = v * edge
    waist = .20 + .92 * smooth(.16, 1.05, h) ** 1.05 + .22 * smooth(.30, 0, h)
    fold = (.055 * np.sin(a * 9 + ph[1]) + .028 * np.sin(a * 17 + ph[2] + h * 2)) * np.where(h < .17, .25, .30 + 1.1 * smooth(.17, .7, h))
    crease = np.abs(np.mod(a * 2.7 + ph[3], 1) - .5) * .09 * h
    rr = waist + fold + crease + lift
    P = np.stack([rr * np.cos(a), rr * np.sin(a), h * 2.35 - 1.25 + .05 * np.sin(u * 14 + ph[0]) * v ** 3], -1)
    keep = inner(nu, nv)
    uv = np.c_[(u * .5 + .5).ravel(), v.ravel()]
    return raw_mesh(name, shell(P, .007, eu, ev), shell_faces(nu, nv).tolist(), PAPER, np.vstack([uv, uv[keep]]))


sheets = [sheet('paper_a', 1, 1.9, math.pi / 2, .10), sheet('paper_b', 2, 1.75, -math.pi / 2 - .5, .05),
          sheet('paper_c', 3, 1.45, -math.pi / 2 + .75, .0)]
band = lathe('band', rounded([(.40, -.95), (.485, -.96), (.47, -.86), (.485, -.76), (.40, -.77)], 14), 320, WAX)


for p in sheets:
    ao = bake_ao(p, .7, (*sheets, band))
    uv_layer(p.data, 'ao', np.c_[ao, ao])


def export(name, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name), use_selection=True, export_format='GLB',
                              export_morph=True, export_morph_normal=True, export_yup=False, export_apply=False,
                              export_animations=False)
    print(name, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')


export('raw.glb', [seal, inlay, rose, rose_far, rose_shade, orbit, head, handle, *sheets, band])
seal.location.x = inlay.location.x = 0
for o, x in ((rose, 3.4), (rose_far, 11.4), (rose_shade, 13.8), (orbit, 3.4), (head, 6), (handle, 6), *((p, 8.6) for p in [*sheets, band])):
    o.location.x = x
orbit.rotation_euler = (.35, -.28, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'cosmic-logo.blend'), compress=True)
