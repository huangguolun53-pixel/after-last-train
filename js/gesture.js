/* 手势识别：MediaPipe Hands 给出 21 个关节点，这里把它们变成游戏动作。
   palm = 张开手掌、五指分开   cross = 食指与中指交叉   fist = 握拳   point = 只伸食指（不触发招式）   none = 其他 */
self.Gesture = (() => {
  const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  // 一根手指伸直的程度 0..1：关节夹角 + 指尖离手腕的距离
  function extend(w, m) {
    const chain = d3(w[m], w[m + 1]) + d3(w[m + 1], w[m + 2]) + d3(w[m + 2], w[m + 3]);
    const straight = d3(w[m], w[m + 3]) / (chain || 1);
    const reach = d3(w[0], w[m + 3]) / (d3(w[0], w[m + 1]) || 1);
    return step(.62, .92, straight) * .55 + step(.92, 1.25, reach) * .45;
  }
  function segHit(a, b, c, d) {
    const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }

  // w: 世界坐标（米）  l: 画面坐标（已按宽高比修正）
  function rules(w, l, prev) {
    const e = [5, 9, 13, 17].map(m => extend(w, m));
    const [ix, mid, ring, pin] = e;
    // 横向轴：小指根 → 食指根。正常时食指尖在食指一侧，交叉时翻到中指另一侧
    const ax = { x: w[5].x - w[17].x, y: w[5].y - w[17].y, z: w[5].z - w[17].z };
    const n = Math.hypot(ax.x, ax.y, ax.z) || 1;
    const lat = (a, b) => ((a.x - b.x) * ax.x + (a.y - b.y) * ax.y + (a.z - b.z) * ax.z) / n;
    const base = Math.max(lat(w[5], w[9]), .008);
    const tip = lat(w[8], w[12]) / base;
    const near = d3(w[8], w[12]) / (d3(w[5], w[17]) || 1);
    const hit = segHit(l[5], l[8], l[9], l[12]) || segHit(l[6], l[8], l[10], l[12]);
    // 只比较手指之间的相对差别：摄像头里蜷起的手指常常看起来只弯了一半
    const low = Math.min(ix, mid), rest = (ring + pin) / 2, len = d3(w[0], w[12]) / (d3(w[0], w[8]) || 1), V = g => ({ g, e, tip, near, len });
    // 指着的时候中指常常没收紧，半弯着伸在外面。中指本来比食指长：指尖没超过食指，就说明它是弯的，仍然算指向
    if (ix > .5 && rest < .5 && near > .30 && len < (prev === 'point' ? 1.035 : prev === 'cross' ? .985 : 1.015) && len > .4 && ix > mid - .25 && !(hit && near < .5)) return { ...V('point'), sure: 1 };
    // 食指中指都伸直、指尖交叠或紧贴，另两指收起。剪刀手的指尖分得很开，不会误触
    if (low > .42 && rest < low - .17 && ring < .86 && pin < .8 && (near < .34 || tip < .25 || (near < .6 && tip < 1.2) || (hit && near < .8))) return V('cross');
    if (ix > .42 && mid < ix - .12 && rest < ix - .16) return V('point');
    // 正对镜头平指时，食指在画面里缩成一小截，伸直程度算不准；改看深度：食指尖比其他指尖明显更靠近镜头
    const dz = [5, 9, 13, 17].map(m => (w[m].z - w[m + 3].z) * 100), lead = dz[0] - Math.max(dz[1], dz[2], dz[3]);
    if (rest < .6 && mid < .62 && lead > (prev === 'point' ? .9 : 1.9)) return V('point');
    if (prev === 'point' && ix > .34 && mid < ix - .06 && rest < ix - .08) return V('point');
    if (low > .60 && rest < .34 && near > .42 && tip > .55 && !hit) return { ...V('point'), sure: 1 }; // 只有食指中指伸着，又没有交叉：算指向，别让红光断掉
    return { g: 'none', e, tip, near, len };
  }

  /*NET*/ /* 小型判别器：手指越正对镜头，关节在画面里越挤成一团，靠规则认不准。
     用几千张随机手型、随机角度的手训练出来，专门补这一块；输出 [其他, 指向, 交叉, 握拳] 的可能性 */
  const feat = w => {
    const D = (a, b) => Math.hypot(w[a].x - w[b].x, w[a].y - w[b].y, w[a].z - w[b].z), S = (D(0, 9) + D(0, 5) + D(0, 17)) / 3 || 1, v = (a, b) => [w[b].x - w[a].x, w[b].y - w[a].y, w[b].z - w[a].z], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cs = (p, q) => dot(p, q) / (Math.hypot(...p) * Math.hypot(...q) + 1e-6), o = [];
    for (const m of [5, 9, 13, 17]) o.push(D(m, m + 3) / S, D(0, m + 3) / S, cs(v(0, m), v(m, m + 1)), cs(v(m, m + 1), v(m + 1, m + 2)), (w[m].z - w[m + 3].z) / S, (w[m].z - w[m + 1].z) / S);
    const X = v(17, 5), n = Math.hypot(...X) || 1, lat = (a, b) => dot(v(b, a), X) / n / S;
    o.push(lat(8, 12), lat(6, 10), lat(7, 11), D(8, 12) / S, D(7, 11) / S, D(8, 16) / S, D(12, 16) / S, D(8, 20) / S, D(8, 4) / S, D(4, 5) / S, D(4, 9) / S, (w[0].z - w[9].z) / S, X[2] / n);
    return o;
  };
  const NET = {"mu":[0.6674,1.4593,0.7721,0.4497,0.1783,0.1252,0.7272,1.3187,0.7181,0.2825,0.1504,0.1647,0.6144,1.031,0.5197,0.2346,0.0089,0.1559,0.4938,0.9543,0.4898,0.4527,0.0395,0.0905,0.207,0.1766,0.1843,0.5739,0.4279,0.7836,0.4311,0.9026,0.7417,0.4782,0.5427,0.6845,-0.2078],"sd":[0.2194,0.4547,0.2285,0.5446,0.3568,0.1022,0.3175,0.5064,0.2461,0.4646,0.4647,0.1226,0.2287,0.3976,0.3369,0.5,0.3788,0.1177,0.1982,0.3118,0.4005,0.3937,0.2998,0.0898,0.2992,0.1218,0.2143,0.3801,0.2492,0.432,0.3723,0.4468,0.3654,0.2436,0.2741,0.3865,0.5331],"w1":[[-0.402,-0.144,0.619,0.138,-0.105,-0.344,-0.119,0.011,-0.128,0.117,-0.029,0.471,0.22,0.189,0.231,0.311,0.172,-0.307,-0.037,0.375,0.094,-0.165,-0.107,-0.42,-0.052,-0.102,-0.334,0.65,-0.414,0.286,-0.519,0.567,0.636,-0.124,0.683,0.485,0.1],[-0.418,0.04,0.103,0.324,-0.419,0.218,-0.114,-0.361,0.571,0.128,-0.313,-0.199,0.147,-0.09,-0.035,0.623,0.023,0.827,0.106,0.279,-0.012,-0.085,0.255,-0.067,-0.076,-0.223,0.252,0.283,0.514,-0.115,-0.224,0.444,0.501,-0.833,0.384,0.436,0.153],[0.586,-0.291,-0.052,-0.244,-0.229,-0.136,0.197,-0.04,-0.652,0.522,0.145,0.207,0.24,-0.007,-0.072,0.219,-0.529,-0.407,-0.042,0.106,0.351,-0.301,0.045,0.165,0.085,-0.129,-0.023,-0.436,-0.391,0.002,0.066,-0.126,0.027,-0.01,0.187,-0.018,-0.263],[-0.163,-0.143,0.227,0.012,-0.353,-0.287,0.053,0.102,0.234,-0.166,0.185,0.613,0.044,0.179,0.512,0.096,-0.161,0.305,0.049,0.353,-0.125,0.34,-0.394,0.057,-0.475,-0.234,0.596,0.03,-0.034,0.659,-0.068,-0.136,-0.215,0.378,-0.944,0.115,0.58],[-0.125,0.438,0.213,0.228,0.061,0.1,0.248,-0.009,0.066,0.157,-0.477,-0.538,0.243,0.618,-0.071,-0.085,0.323,-0.306,-0.367,-0.063,-0.254,0.154,-0.217,-0.077,0.055,0.563,-0.187,-0.141,-0.085,0.288,-0.17,-0.188,-0.64,-0.287,0.526,0.153,-0.888],[-0.316,-0.078,0.384,0.029,-0.302,0.441,0.093,0.649,-0.073,-0.296,-0.376,-0.351,0.037,0.111,0.003,0.029,-0.524,-0.198,0.246,0.235,0.151,0.587,-0.028,0.868,0.159,-0.477,0.774,-0.613,0.178,0.054,-0.192,-0.048,-0.13,0.303,-0.028,-0.306,0.066],[0.344,0.296,-0.085,0.005,-0.451,0.311,0.494,0.116,0.035,0.005,-0.355,-0.382,-0.199,-0.338,0.079,-0.32,-0.454,-0.27,-0.634,-0.16,-0.34,0.734,0.059,-0.101,0.535,0.264,-0.003,-0.135,-0.42,0.173,0.193,0.069,0.082,0.162,0.033,0.73,-0.26],[0.036,0.304,-0.024,0.554,-0.592,-0.291,-0.441,0.275,-0.22,-0.402,0.145,-0.015,0.39,-0.25,-0.31,0.501,-0.096,0.041,-0.293,0.413,-0.254,-0.146,0.103,0.365,-0.201,-0.342,-0.249,-0.707,0.21,0.024,0.344,0.449,-0.064,-0.007,0.18,-0.27,0.476],[-0.295,0.464,0.095,-0.0,0.157,0.386,0.21,-0.128,-0.122,-0.046,-0.282,-0.488,-0.203,-0.323,-0.389,0.508,0.032,-0.724,-0.099,0.031,-0.006,-0.22,-0.136,0.004,0.164,-0.274,0.049,-0.149,0.198,0.058,0.366,0.271,-0.166,0.48,-0.182,-0.39,-0.486],[-0.167,0.235,0.174,0.118,0.293,0.069,-0.347,0.115,0.369,0.654,0.235,0.148,0.331,0.293,-0.037,-0.159,0.215,0.485,-0.174,0.355,0.101,-0.167,-0.589,0.09,0.599,-0.246,0.52,-0.216,-0.026,0.118,-0.172,-0.027,0.09,-0.723,-0.194,0.62,-0.568],[-0.195,-0.531,0.007,0.074,0.302,-0.07,0.281,-0.051,0.335,-0.204,0.065,0.006,-0.235,-0.129,-0.035,0.044,0.461,0.764,0.233,-0.346,-0.292,0.267,0.065,-0.104,0.028,0.28,-0.097,-0.043,-0.884,-0.679,0.172,0.533,-0.127,-0.247,0.568,-0.578,-0.1],[0.506,-0.179,0.406,0.263,-0.114,0.153,0.144,-0.132,-0.11,-0.014,0.246,-0.386,-0.423,-0.405,0.225,-0.412,0.145,-0.191,-0.164,0.082,0.069,0.202,-0.065,0.056,-0.637,-0.223,-0.043,-0.416,-0.23,-0.19,0.471,-0.207,0.094,0.306,-0.106,0.445,0.771],[-0.225,0.542,0.04,-0.397,0.139,-0.52,0.273,0.111,-0.05,-0.298,-0.376,0.176,-0.182,-0.687,-0.015,-0.293,0.029,0.016,0.31,-0.273,0.418,0.395,0.688,-0.597,-0.029,0.357,-0.105,0.133,0.199,0.359,-0.249,0.114,-0.016,0.489,0.084,0.171,-0.401],[-0.055,-0.776,0.239,0.026,-0.142,-0.269,-0.017,-0.296,0.204,-0.007,0.015,0.307,0.52,0.304,0.521,-0.482,-0.05,0.394,0.081,-0.111,0.118,-0.2,0.166,-0.181,0.607,0.14,-0.174,-0.068,0.663,0.051,0.508,0.019,-0.251,-0.937,0.056,-0.741,-0.144],[-0.296,-0.003,0.371,0.079,0.781,-0.236,0.224,0.377,-0.094,0.321,-0.015,0.684,0.388,-0.338,0.109,0.121,-0.096,-0.428,-0.427,0.079,-0.25,0.03,0.215,-0.003,0.512,-0.526,-0.411,-0.259,-0.079,-0.21,0.194,-0.071,0.592,0.048,0.126,0.639,0.878],[0.144,0.337,0.492,-0.229,-0.061,-0.532,0.319,-0.077,-0.386,-0.265,0.223,0.109,0.652,0.43,0.303,0.049,0.321,-0.777,0.247,-0.14,0.119,0.076,-0.103,-0.21,-0.039,-0.173,-0.074,-0.219,0.487,-0.266,-0.696,0.262,-0.318,0.875,-0.294,0.161,-0.193],[0.14,-0.117,0.021,-0.171,-0.078,0.192,-0.458,-0.22,-0.363,-0.081,-0.144,0.04,-0.384,-0.77,-0.037,-0.318,-0.382,0.108,0.57,-0.072,-0.278,0.131,-0.238,-0.088,0.461,-0.302,0.091,0.214,0.452,-0.22,0.252,-0.13,-0.6,0.018,-0.348,0.502,0.343],[0.213,-0.501,-0.136,0.257,-0.198,0.369,0.52,-0.075,0.468,-0.213,-0.066,0.482,-0.127,0.136,0.192,0.485,0.53,0.536,0.046,-0.342,-0.067,-0.132,-0.104,0.024,0.009,-0.111,0.136,-0.456,-0.49,-0.602,-0.776,-0.131,-0.612,-0.108,0.024,0.078,0.356],[0.186,-0.177,-0.08,-0.119,-0.592,-0.168,-0.084,0.963,0.116,0.074,0.18,0.266,-0.229,0.113,0.074,0.213,-0.281,-0.083,0.064,0.643,-0.027,-0.227,-0.006,-0.039,-0.374,-0.203,-0.497,0.278,0.605,0.094,-0.214,0.748,-0.336,-0.14,0.053,-0.235,-0.58],[-0.384,0.174,-0.045,0.146,0.109,0.089,0.376,-0.602,0.435,0.264,-0.819,-0.503,-0.308,-0.02,-0.194,-0.465,0.346,0.213,0.21,0.24,-0.532,0.265,0.274,-0.183,0.025,-0.073,-0.4,0.528,0.183,0.607,-0.434,0.787,-0.282,0.08,0.012,0.04,-0.105],[0.405,0.614,0.478,0.193,0.097,-0.162,-0.489,0.445,0.44,-0.314,-0.238,0.202,-0.014,0.666,0.413,0.31,0.17,-0.195,-0.006,-0.417,0.081,-0.086,0.128,-0.25,-0.327,0.075,0.187,-0.422,-0.556,-0.319,-0.132,0.342,-0.328,-0.282,0.13,0.168,0.655],[0.07,0.072,-0.428,-0.082,-0.06,0.114,0.047,0.248,0.047,0.214,0.262,0.428,-0.285,-0.013,0.051,-0.344,0.104,-0.109,0.068,-0.108,-0.338,0.123,0.175,-0.173,-0.254,-0.104,-0.325,-0.461,-0.694,-0.459,-0.23,-0.459,0.316,-0.138,0.152,-0.221,-0.259],[-0.334,0.251,-0.032,-0.044,-0.613,0.001,-0.184,0.295,0.58,0.629,0.015,0.238,0.36,0.534,-0.08,-0.078,-0.093,-0.332,-0.285,0.408,-0.268,0.054,-0.004,-0.023,-0.166,-0.317,-0.343,0.055,0.623,0.119,0.223,0.729,0.494,-0.371,0.144,0.763,0.14],[-0.463,-0.391,-0.026,-0.032,-0.162,-0.216,0.441,-0.188,0.347,0.09,-0.538,-0.069,0.02,-0.177,0.063,0.063,-0.407,0.666,-0.523,-0.125,-0.359,-0.053,-0.853,0.063,0.703,-0.279,-0.425,0.428,0.402,-0.157,-0.102,0.112,0.086,-0.291,0.068,0.043,-0.048],[-0.033,-0.048,0.529,0.247,0.658,-0.696,-0.55,0.728,0.051,0.511,0.421,-0.598,-0.419,0.324,-0.553,0.384,0.129,0.286,0.077,0.59,0.241,-0.081,0.221,0.235,0.028,0.214,0.321,-0.084,0.254,-0.253,0.506,0.238,0.158,0.074,-0.474,0.285,-0.324],[0.065,-0.243,0.117,0.204,0.234,0.755,0.2,0.412,0.489,0.437,-0.223,0.604,0.263,0.23,-0.106,0.07,-0.284,0.159,-0.625,-0.049,-0.006,-0.566,-0.145,0.241,0.023,0.041,-0.275,-0.305,-0.442,-0.084,-0.435,-0.043,0.332,-0.482,-0.591,0.094,-0.301],[0.213,0.346,0.508,0.097,-0.319,0.236,0.287,-0.098,0.252,-0.11,-0.245,0.35,-0.355,0.005,0.08,-0.434,-0.229,0.309,0.169,-0.371,-0.115,-0.447,0.145,-0.188,-0.493,-0.135,0.101,-0.143,-0.076,0.273,0.161,-0.344,-0.682,0.36,-0.102,-0.297,-0.03],[0.016,-0.19,0.085,-0.014,0.011,0.3,0.218,-0.07,-0.031,-0.211,-0.033,-0.007,0.18,0.393,0.021,0.053,-0.011,-0.337,-0.091,0.029,-0.007,-0.065,-0.008,-0.172,-0.877,0.139,-0.027,-0.016,0.147,-0.255,-0.29,0.015,-0.539,-0.79,-0.651,-0.207,-0.235],[0.015,-0.187,-0.115,0.138,-0.178,0.431,0.03,-0.356,-0.145,-0.165,-0.368,0.239,0.071,0.385,-0.033,0.168,-0.092,-0.319,0.373,-0.445,0.134,-0.342,-0.411,-0.255,-0.147,-0.278,0.195,-0.264,-0.056,-0.442,-0.095,0.23,0.553,0.487,-0.247,0.623,-0.593],[-0.351,-0.026,0.287,0.079,0.198,0.384,0.257,-0.237,0.008,0.158,-0.046,-0.018,-0.516,-0.607,-0.475,-0.269,-0.333,0.515,-0.141,0.208,0.033,-0.59,0.045,-0.118,-0.439,-0.453,0.005,-0.478,0.002,0.175,0.218,-0.125,0.007,0.358,0.231,-0.215,-0.156],[0.22,-0.111,-0.097,-0.005,0.312,0.236,0.108,-0.049,-0.044,0.302,0.191,-0.034,0.564,-0.081,0.177,-0.397,-0.02,-0.092,-0.494,0.208,0.212,-0.16,-0.042,-0.426,-0.608,0.525,-0.121,0.22,-0.099,-0.201,0.067,-0.006,0.063,-0.363,-0.167,0.691,-0.008],[0.053,0.422,0.184,-0.056,0.506,-0.55,0.053,-0.009,0.143,-0.178,0.193,0.42,0.254,0.196,0.573,-0.128,0.075,-0.291,-0.192,0.029,0.196,-0.108,0.163,0.248,0.093,-0.412,0.429,-0.945,-0.162,-0.048,-0.201,0.583,-0.355,-0.124,-0.301,-0.567,-0.159]],"b1":[0.258,-0.239,-0.24,0.185,0.695,0.181,0.313,-0.421,0.272,0.193,-0.184,-0.974,0.126,0.322,-0.14,0.392,0.527,0.371,0.309,0.457,-0.741,-0.324,0.391,-0.561,-0.586,0.448,0.788,0.596,0.23,0.227,0.485,0.228],"w2":[[0.116,-1.646,-0.183,-1.384,-0.914,0.252,0.993,-1.233,0.332,0.627,0.007,-0.908,-0.939,1.071,-0.223,1.101,-0.105,1.063,-0.289,-0.182,1.621,0.368,1.163,-0.752,1.186,-0.964,0.059,-0.127,-0.599,0.728,0.11,-1.194],[0.862,0.872,0.683,0.252,0.079,1.113,-0.804,0.36,0.639,0.231,-1.286,-0.882,1.067,-0.597,1.515,-0.893,-0.831,-0.601,-1.308,1.311,-0.894,0.784,-0.661,1.388,-0.667,-0.202,0.982,0.442,0.038,-0.966,0.834,0.384],[-1.63,0.018,-1.203,1.062,1.299,-1.458,-0.443,0.981,0.268,-0.017,-0.244,1.062,0.086,-1.339,0.234,0.652,0.802,-0.908,0.451,-0.821,-0.625,-0.435,-0.006,0.45,-0.068,0.783,-0.763,-1.204,-1.224,0.173,0.326,0.885],[0.373,0.62,-0.143,-0.097,0.483,-0.221,0.59,0.429,-1.243,-1.621,1.216,0.819,-0.769,0.564,-1.468,-0.595,0.613,0.311,0.852,-1.215,-0.677,-0.667,-1.408,-0.353,-1.242,0.909,-0.746,-0.075,0.412,0.55,-0.74,0.463]],"b2":[-0.06,0.394,-0.132,0.188]};
  const guess = w => {
    const x = feat(w).map((v, i) => clamp((v - NET.mu[i]) / NET.sd[i], -4, 4)), lay = (W, b, x) => W.map((r, i) => r.reduce((s, q, j) => s + q * x[j], b[i])), h = lay(NET.w1, NET.b1, x).map(v => Math.max(0, v)), o = lay(NET.w2, NET.b2, h), mx = Math.max(...o), e = o.map(v => Math.exp(v - mx)), n = e.reduce((a, b) => a + b, 0); return e.map(v => v / n);
  };
  // 规则与判别器合议
  function classify(w, l, prev) {
    const r = rules(w, l, prev), p = guess(w), q = w[0], m = w[9], tilt = (q.y - m.y) / (Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z) || 1); r.p = p;
    // 手掌放平、朝着镜头时，伸出的食指和拳头几乎长得一样：这时一律算指向，拳头立起来才算握拳
    const up = tilt > .28, need = prev === 'point' ? .85 : prev === 'fist' ? .4 : tilt > .45 ? .55 : .8, fist = up && p[3] > need, pt = p[1] + (tilt < .45 && !fist && !up ? p[3] : 0);
    const bent = r.g === 'point' && r.len < .97 && r.near > .42; // 中指明显弯着：不可能是交叉
    r.g = r.g === 'cross' && p[2] > .15 || p[2] > .8 && !bent ? 'cross' : fist ? 'fist' : pt > (prev === 'point' ? .35 : .45) || r.g === 'point' && (r.sure || p[0] < .93) && p[3] < .5 ? 'point' : 'none'; r.f = up ? p[3] : 0; return r;
  }
  /*/NET*/
  // 张开手掌：四指都伸直，指尖彼此分得开。并拢的手（合十之前）不算
  function spread(w, r, prev) { const e = r.e, k = prev === 'palm' ? 1 : 0, pw = d3(w[5], w[17]) || 1, s = (d3(w[8], w[12]) + d3(w[12], w[16]) + d3(w[16], w[20])) / pw; r.sp = s; return r.g !== 'cross' && !(r.p && r.p[3] > .6) && Math.min(...e) > .74 - .26 * k && (e[0] + e[1] + e[2] + e[3]) / 4 > .90 - .20 * k && s > 1.60 - .22 * k; }

  /* 手指运动预测：用最近 5 帧的位移推算“画面真正显示出来的那一刻”手指在哪。
     系数由大量模拟挥手轨迹拟合得到（三行分别对应提前量的 0/1/2 次项） */
  const W0 = [[-.47, .13, .26, .06], [3.31, 1.28, -.82, -1.01], [-.38, -.38, -.06, .19]], DT = 1 / 30, SENSOR = .03, SCREEN = .028;
  class Aim {
    constructor() { this.reset(); }
    reset() { this.q = []; this.s = null; this.o = null; }
    push(x, y, t) {
      const q = this.q, p = q[q.length - 1]; if (p && t <= p[0]) t = p[0] + .001; if (p && t - p[0] > .3) this.reset();
      this.q.push([t, x, y]); while (this.q.length > 24) this.q.shift();
      // 慢动作时轻微平滑，手停住就稳；一动起来立刻跟手
      if (!this.s || !p) this.s = [x, y]; else { const dt = clamp(t - p[0], .008, .2), v = this.sp = Math.hypot(...this.d(0)) / DT, a = 1 - Math.exp(-dt * (13 + 420 * Math.max(0, v - .05))); this.s[0] += (x - this.s[0]) * a; this.s[1] += (y - this.s[1]) * a; }
    }
    z(t) { const q = this.q; let i = q.length - 1; while (i > 0 && q[i - 1][0] >= t) i--; if (i < 1) return q[0]; const a = q[i - 1], b = q[i], k = clamp((t - a[0]) / (b[0] - a[0])); return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    d(k) { const T = this.q[this.q.length - 1][0], a = this.z(T - k * DT), b = this.z(T - (k + 1) * DT); return [a[1] - b[1], a[2] - b[2]]; }
    at(now) { // now：秒，与 push 的时间同一时钟
      if (!this.s) return [.5, .5]; const T = this.q[this.q.length - 1][0], h = clamp(now - T + SENSOR + SCREEN, .03, .15) / .1; let ox = 0, oy = 0, sp = 0;
      for (let k = 0; k < 4; k++) { const w = W0[0][k] + W0[1][k] * h + W0[2][k] * h * h, e = this.d(k); ox += w * e[0]; oy += w * e[1]; if (k < 2) sp = Math.max(sp, Math.hypot(e[0], e[1])); }
      const g = step(.008, .028, sp), late = clamp(1 - (now - T - .14) / .12), n = Math.hypot(ox, oy), lim = Math.min(1, .5 / (n + 1e-6)); return [this.s[0] + ox * g * late * lim, this.s[1] + oy * g * late * lim];
    }
  }

  /* 准星 = 指尖位置 + 手指朝向。只转手腕、不移动手，光束也会跟着转。
     cal 由“指着红点”的三点校准得到：屏幕坐标 = 中心 + 增益 ×（特征 - 特征中心） */
  const DIR = .17, CAL0 = { x: 0, y: -.095, gx: 1.95, gy: 2.05 };
  let cal = { ...CAL0 };

  class Slot {
    constructor(side) { this.side = side; this.seen = false; this.g = 'none'; this.v = {}; this.lost = 9; this.aim = new Aim(); this.f = { x: 0, y: 0 }; }
    update(raw, dt, cap) {
      if (!raw) { this.lost += dt; if (this.lost > .28) { this.seen = false; this.g = 'none'; this.v = {}; this.aim.reset(); } return; }
      this.lost = 0; this.seen = true; this.w = raw.w; this.l = raw.l; this.l0 = raw.l0; this.info = raw.c;
      // 投票：命中的手势加分、其余缓慢扣分，单帧误判不会打断动作。指向只要认出一帧就生效
      for (const g of ['none', 'point', 'palm', 'cross', 'fist']) this.v[g] = clamp((this.v[g] || 0) + (g === raw.c.g ? dt * (g === 'none' ? .9 : 1.9) : -dt * (raw.c.g === 'none' ? 1 : 1.7)), 0, .26);
      const top = Object.keys(this.v).reduce((a, b) => this.v[b] > this.v[a] ? b : a); if (top !== this.g && this.v[top] > (top === 'none' ? .11 : top === 'cross' ? (this.g === 'point' ? .15 : .07) : top === 'fist' ? .10 : top === 'palm' ? .045 : .012)) this.g = top;
      const t = raw.l0[8], w = raw.w, L = .075;
      this.f = { x: (.5 - t.x) - (w[8].x - w[5].x) / L * DIR, y: (t.y - .42) + (w[8].y - w[5].y) / L * DIR };
      this.aim.push(.5 + (this.f.x - cal.x) * cal.gx, .5 + (this.f.y - cal.y) * cal.gy, cap / 1000);
    }
    // 画面显示出来的那一刻手指应该在哪：抵消摄像头、识别和屏幕的延迟
    now() { const [x, y] = this.aim.at(performance.now() / 1000); return { x: clamp(x, .01, .99), y: clamp(y, .02, .98) }; }
  }

  const slots = { L: new Slot('L'), R: new Slot('R') };

  /* 双手合十。两只手一贴紧，识别引擎就只看得见一只、甚至一只都看不见，所以看的是“合拢的过程”：
     两只竖着的手越靠越近，然后并成一只（或者突然不见了）；或者一只竖着的手从正面变成了侧面 */
  const PR = { on: 0, two: -9, d: 9, x: 0, y: 0, L: .2, thin: 0, lost: 0, t: 0 };
  const lerp1 = (a, b, k) => a + (b - a) * k;
  function pray(r, aspect, cap, dt) {
    const t = cap / 1000, H = []; if (t < PR.t) { PR.two = -9; } PR.t = t; for (const l of r.l) { const d = (a, b) => Math.hypot((l[a].x - l[b].x) * aspect, l[a].y - l[b].y), L = d(0, 9) || 1; H.push({ x: l[9].x * aspect, y: l[9].y, L, w: d(5, 17) / L, open: (l[0].y - l[12].y) / L > 1.25 && Math.min(d(0, 8), d(0, 12), d(0, 16), d(0, 20)) / L > 1.2 }); }
    const O = H.filter(h => h.open), was = PR.on; let hit = 0;
    if (O.length > 1) { const [a, b] = O, L = (a.L + b.L) / 2, d = Math.hypot(a.x - b.x, a.y - b.y) / L; PR.in = d < PR.d - .02 || t - PR.two > .3 ? (d < PR.d - .02 ? 1 : 0) : PR.in; PR.d = d; { const y = (a.y + b.y) / 2; PR.vy = t - PR.two < .2 ? lerp1(PR.vy || 0, (y - PR.y) / Math.max(dt, .01), .5) : 0; PR.y = y; } PR.x = (a.x + b.x) / 2; PR.L = L; PR.two = t; if (d < .95 && Math.abs(a.y - b.y) < .5 * L) hit = 1; }
    else if (t - PR.two < .55 && PR.d < 2.3 && PR.in) { const h = H[0]; if (!h ? PR.y < .82 && PR.y > .08 && !(PR.vy > .7) : h.open && Math.hypot(h.x - PR.x, h.y - PR.y) < .75 * PR.L) hit = 1; }
    const s = O.length === 1 ? O[0] : null; PR.thin = s && s.w < .42 ? PR.thin + 1 : Math.max(0, PR.thin - .5); if (PR.thin >= 2) hit = 1;
    PR.k = hit ? (PR.k || 0) + 1 : 0; if (PR.k >= 2 || hit && O.length < 2) PR.on = 1; // 看清楚一次就算
    if (PR.on) { const apart = O.length > 1 && PR.d > 1.35, other = H.length && !O.length; PR.lost = hit || O.length && !apart ? 0 : PR.lost + dt * (apart || other ? 2 : 1); if (PR.lost > .5) { PR.on = 0; PR.two = -9; PR.thin = 0; } }
    PR.near = PR.on || t - PR.two < .3 && PR.d < 1.9; api.pray = !!PR.on; return PR;
  }
  function onResults(r, dt, aspect, cap) {
    const near = pray(r, aspect, cap, dt).near;
    const out = { L: null, R: null };
    const n = r.l.length;
    for (let i = 0; i < n; i++) {
      const l0 = r.l[i], w = r.w[i];
      if (!w) continue;
      const h = r.h[i];
      // 这一版引擎对未镜像的画面直接给出真实的左右手（与旧版相反，已用左右手画面逐一验证）
      let side = h.label === 'Left' ? 'L' : 'R';
      const l = l0.map(p => ({ x: p.x * aspect, y: p.y, z: p.z }));
      const raw = { l0, l, w, c: classify(w, l, slots[side].g), s: h.score }; if (spread(w, raw.c, slots[side].g)) raw.c.g = near || PR.in && PR.t - PR.two < .2 && PR.d < 3.2 ? 'none' : 'palm';
      if (out[side]) {
        // 同一只手被识别两次就丢掉分数低的；两只不同的手则按左右位置分配
        const a = out[side], gap = Math.hypot(a.l0[9].x - l0[9].x, a.l0[9].y - l0[9].y);
        if (gap < .12) { if (raw.s > a.s) out[side] = raw; continue; }
        const [left, right] = a.l0[9].x > l0[9].x ? [a, raw] : [raw, a];
        out.L = left; out.R = right; continue;
      }
      out[side] = raw;
    }
    if (near) for (const k of ['L', 'R']) if (out[k]) out[k].c = { ...out[k].c, g: 'none', f: 0 }; // 双手快合上时，不要误放别的招
    slots.L.update(out.L, dt, cap); slots.R.update(out.R, dt, cap);
  }

  /* ---------- 加载模型与摄像头 ---------- */
  const PARTS = 10;
  const api = { slots, classify, onResults, live: false, video: null, fps: 0, delay: 0, ms: 0, onFrame: null, worker: null };
  api.setCal = c => { cal = { ...CAL0, ...(c || {}) }; for (const k in slots) slots[k].aim.reset(); };
  // pts: [{sx, sy, x, y}]，sx/sy 为屏幕目标，x/y 为当时的手指特征
  api.fit = pts => {
    const one = (s, f) => { const n = pts.length, ms = pts.reduce((a, p) => a + p[s], 0) / n, mf = pts.reduce((a, p) => a + p[f], 0) / n; let a = 0, b = 0; for (const p of pts) { a += (p[f] - mf) * (p[s] - ms); b += (p[f] - mf) ** 2; } let g = b > .0012 ? a / b : 0; const d = f === 'x' ? CAL0.gx : CAL0.gy; g = g > .5 ? clamp(g, .9, 4.2) : d; return [mf - (ms - .5) / g, g]; };
    const [x, gx] = one('sx', 'x'), [y, gy] = one('sy', 'y'), err = Math.max(...pts.map(p => Math.hypot(.5 + (p.x - x) * gx - p.sx, .5 + (p.y - y) * gy - p.sy))); return { x, y, gx, gy, err };
  };
  api.camera = async () => {
    const st = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60, min: 15 }, facingMode: 'user' }, audio: false });
    const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = st;
    await v.play(); api.video = v; api.stream = st;
  };
  let send = null, wait = null, lastCap = 0;
  function receive(m) {
    if (m.t === 'tick') { api.tick && api.tick(); return; } const w = wait; wait = null;
    if (m.t === 'res') {
      const now = performance.now(), dt = clamp((m.cap - lastCap) / 1000, .008, .2); if (m.aspect) api.aspect = m.aspect; lastCap = m.cap; api.lastRes = now; api.fps += (1 / dt - api.fps) * .08; api.delay += (now - m.cap - api.delay) * .1; api.ms += (m.ms - api.ms) * .1; api.duo = m.duo; if (m.gap) api.cam = 1000 / m.gap;
      if (api.live || w) { onResults(m, dt, api.aspect || 1.333, m.cap); api.onFrame && api.onFrame(m); }
    }
    w && (m.t === 'err' ? w.no(new Error(m.m)) : w.ok(m));
  }
  const ask = (m, tr) => new Promise((ok, no) => { wait = { ok, no }; send(m, tr); });
  api.load = async progress => {
    if (api.ready) return; let n = 0; api.tick = () => progress && progress(Math.min(.97, ++n / (PARTS + 2))); progress && progress(0); const o = { t: 'init', parts: PARTS, origin: performance.timeOrigin };
    try {
      const w = new Worker('js/hand-worker.js'); w.onmessage = e => receive(e.data); w.onerror = e => receive({ t: 'err', m: e.message || 'worker' }); send = (m, tr) => w.postMessage(m, tr || []);
      await ask(o); api.worker = w; if ((navigator.hardwareConcurrency || 2) >= 4) api.scout(o);
    } catch (e) { // 后台线程不可用：退回主线程
      console.warn('worker unavailable:', e); n = 0; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/hand-worker.js'; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.append(s); });
      self.HandCore.post = receive; send = m => self.HandCore.handle(m); await ask(o);
    }
    api.ready = true; progress && progress(1);
  };
  // 侦察线程：在后台慢慢准备，好了就接上；失败也不影响主线程的识别
  api.scout = o => { try { const b = new Worker('js/hand-worker.js'); b.onerror = () => { }; b.onmessage = e => { if (e.data.t === 'ready') { const c = new MessageChannel(); b.postMessage({ t: 'scout', port: c.port1 }, [c.port1]); api.worker.postMessage({ t: 'port', port: c.port2 }, [c.port2]); api.scouting = 1; } }; b.postMessage({ ...o, scout: true }); } catch (e) { } };
  // 送一帧去识别；src 可以是视频或画布
  api.push = async (src, cap = performance.now()) => {
    const W = src.videoWidth || src.width, H = src.videoHeight || src.height; api.aspect = W / H; const w = Math.min(640, W), img = await createImageBitmap(src, { resizeWidth: w, resizeHeight: Math.round(w * H / W), resizeQuality: 'low' });
    return ask({ t: 'frame', img, cap }, [img]);
  };
  api.start = () => {
    if (api.live) return; api.live = true; const v = api.video, tr = api.stream && api.stream.getVideoTracks()[0];
    if (api.worker && tr && self.MediaStreamTrackProcessor) try { // 摄像头直通后台线程
      const p = new MediaStreamTrackProcessor({ track: tr, maxBufferSize: 1 }), r = p.readable; api.worker.postMessage({ t: 'track', r }, [r]); api.direct = true; const t0 = performance.now();
      setTimeout(() => { if (api.live && !(api.lastRes > t0)) { api.direct = false; api.worker.postMessage({ t: 'on', v: false }); relay(v); } }, 3000); return; // 没有画面过来就换回老办法
    } catch (e) { console.warn('direct camera unavailable:', e); }
    relay(v);
  };
  document.addEventListener('visibilitychange', () => { if (api.direct && api.worker) api.worker.postMessage({ t: 'on', v: !document.hidden }); }); // 切到别的标签页就不再识别
  function relay(v) {
    let busy = false, next = null;
    const run = async cap => { if (busy) { next = cap; return; } busy = true; try { await api.push(v, cap); } catch (e) { api.error = e; } busy = false; if (next !== null && api.live) { const c = next; next = null; run(c); } }; // 永远只处理最新的一帧，不排队
    if (v.requestVideoFrameCallback) { const cb = (now, m) => { if (!api.live) return; v.requestVideoFrameCallback(cb); const c = m && m.captureTime; run(c && now - c < 400 && now >= c ? c : now - 25); }; v.requestVideoFrameCallback(cb); }
    else { let seen = -1; const poll = () => { if (!api.live) return; if (v.currentTime !== seen) { seen = v.currentTime; run(performance.now() - 25); } setTimeout(poll, 5); }; poll(); }
  }
  api.stop = () => { api.live = false; api.pray = false; PR.on = 0; PR.two = -9; api.stream && api.stream.getTracks().forEach(t => t.stop()); slots.L.update(null, 1); slots.R.update(null, 1); };
  return api;
})();
