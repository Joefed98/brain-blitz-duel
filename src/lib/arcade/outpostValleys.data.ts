/**
 * Outpost's six valleys (outpostRev 3), drawn by hand on a field of 360 x 470 px; each is also dealt mirrored
 * (outpostValleysMap.ts). Stored rounds read them, so a valley that has been dealt never changes: add new ones at the end.
 */
import type { ValleyNet } from "./outpostValleysMap";

export const VALLEY_NETS: readonly ValleyNet[] = [
  {
    // One road in. Bridge on the near side, ford on the far one; they meet, then part again round a hill.
    name: "Horseshoe",
    nodes: { in: [96, -20, 0, 60], f: [96, 56, 6, 50], j: [184, 262, 20, 40], b: [180, 424, 0, 30] },
    edges: {
      road: ["in", "f"],
      bridge: ["f", "j", [84, 116], [84, 200]],
      ford: ["f", "j", [190, 84], [284, 124], [286, 200], [240, 240]],
      left: ["j", "b", [96, 296], [62, 346], [100, 398]],
      right: ["j", "b", [274, 300], [302, 348], [262, 398]],
    },
    ways: [{ down: ["road", "bridge", "left"], up: ["road", "ford", "left"] }, { down: ["road", "bridge", "right"], up: ["road", "ford", "right"] }],
    river: [[-20, 160], [90, 164], [180, 172], [286, 166], [380, 158]],
    sites: [[2, [[122, 110], [214, 128], [40, 118], [230, 50]]], [2, [[186, 216], [102, 256], [272, 262]]], [2, [[142, 326], [222, 326], [40, 296], [324, 296]]]],
    air: [[[330, -20], [300, 200]], [[30, -20], [40, 210]]],
    base: [180, 424], even: 109, pace: 114,
  },
  {
    // Two roads in, side by side to the base. The link above the river joins them.
    name: "Two Gates",
    nodes: { a: [82, -20, 0, 60], c: [284, -20, 0, 60], f: [82, 52, 4, 46], m: [284, 112, 0, 40], b: [180, 424, 0, 30] },
    edges: {
      roada: ["a", "f"],
      roadc: ["c", "m"],
      link: ["f", "m", [150, 78], [226, 78]],
      bridge: ["f", "b", [74, 112], [76, 196], [128, 262], [72, 336], [108, 398]],
      ford: ["m", "b", [282, 196], [232, 262], [290, 336], [252, 398]],
    },
    ways: [{ down: ["roada", "bridge"], up: ["roada", "link", "ford"] }, { down: ["roadc", "ford"] }],
    river: [[-20, 166], [80, 158], [180, 150], [284, 158], [380, 168]],
    sites: [[2, [[112, 110], [216, 110], [38, 114], [242, 46], [182, 216]]], [2, [[76, 272], [132, 366], [38, 318]]], [2, [[290, 248], [230, 368], [326, 306]]]],
    air: [[[180, -20], [150, 200]], [[180, -20], [214, 200]]],
    base: [180, 424], even: 94, pace: 98,
  },
  {
    // Two roads in that cross in the middle of the valley.
    name: "Crossroads",
    nodes: { a: [96, -20, 0, 60], c: [270, -20, 0, 60], f: [92, 48, 0, 46], m: [276, 104, 0, 40], b: [180, 424, 0, 30] },
    edges: {
      roada: ["a", "f"],
      roadc: ["c", "m"],
      link: ["f", "m", [150, 82], [222, 72]],
      bridge: ["f", "b", [84, 112], [90, 190], [180, 266], [284, 322], [254, 398]],
      ford: ["m", "b", [274, 190], [180, 266], [76, 322], [106, 398]],
    },
    ways: [{ down: ["roada", "bridge"], up: ["roada", "link", "ford"] }, { down: ["roadc", "ford"] }],
    river: [[-20, 146], [90, 150], [180, 156], [276, 150], [380, 142]],
    sites: [[2, [[118, 108], [228, 110], [150, 40]]], [2, [[180, 222], [252, 260], [106, 260], [58, 204], [298, 220]]], [2, [[148, 332], [212, 332], [48, 384], [312, 384]]]],
    air: [[[330, -20], [320, 220]], [[30, -20], [40, 220]]],
    base: [180, 424], even: 99, pace: 108,
  },
  {
    // The bridge in the middle, the ford far off to one side; the ford's road never meets the other until the base.
    name: "Delta",
    nodes: { in: [250, -20, 0, 60], f: [236, 46, -16, 40], j: [196, 232, 0, 40], k: [72, 320, 6, 40], b: [180, 424, 0, 30] },
    edges: {
      road: ["in", "f"],
      bridge: ["f", "j", [202, 100], [196, 166]],
      ford: ["f", "k", [150, 70], [66, 104], [50, 176], [56, 250]],
      left: ["j", "k", [150, 268], [92, 282]],
      tail: ["k", "b", [106, 396]],
      right: ["j", "b", [272, 276], [304, 340], [260, 400]],
    },
    ways: [{ down: ["road", "bridge", "left", "tail"], up: ["road", "ford", "tail"] }, { down: ["road", "bridge", "right"], up: ["road", "ford", "tail"] }],
    river: [[-20, 176], [50, 170], [120, 158], [196, 160], [290, 150], [380, 156]],
    sites: [[2, [[164, 108], [238, 106], [120, 34], [24, 112]]], [2, [[120, 236], [236, 214], [206, 290], [300, 250]]], [2, [[116, 338], [258, 350], [36, 340]]]],
    air: [[[120, -20], [120, 210]], [[330, -20], [330, 210]]],
    base: [180, 424], even: 105, pace: 104,
  },
  {
    // The river is high. Below it a short way straight down one side and a long way round the other.
    name: "Long Loop",
    nodes: { in: [180, -20, 0, 50], f: [180, 30, 0, 30], j: [236, 186, 0, 36], b: [180, 424, 0, 30] },
    edges: {
      road: ["in", "f"],
      bridge: ["f", "j", [236, 62], [248, 118]],
      ford: ["f", "j", [96, 56], [70, 112], [108, 172], [176, 166]],
      left: ["j", "b", [180, 230], [70, 236], [60, 308], [140, 318], [118, 392]],
      right: ["j", "b", [296, 250], [294, 330], [256, 396]],
    },
    ways: [{ down: ["road", "bridge", "left"], up: ["road", "ford", "left"] }, { down: ["road", "bridge", "right"], up: ["road", "ford", "right"] }],
    river: [[-20, 120], [70, 112], [180, 104], [248, 108], [380, 118]],
    sites: [[2, [[246, 26], [274, 176], [34, 70], [84, 196]]], [2, [[134, 276], [238, 238], [200, 284], [314, 216]]], [2, [[176, 352], [88, 352], [244, 350], [334, 330]]]],
    air: [[[30, -20], [24, 210]], [[330, -20], [338, 210]]],
    base: [180, 424], even: 98, pace: 116,
  },
  {
    // The roads part first and meet again above a low river; then the bridge, or the ford round to the base.
    name: "High Fork",
    nodes: { in: [180, -20, 0, 50], f: [180, 26, 0, 30], j: [150, 190, -6, 36], b: [180, 424, 0, 30] },
    edges: {
      road: ["in", "f"],
      left: ["f", "j", [96, 50], [64, 112], [96, 164]],
      right: ["f", "j", [272, 52], [300, 112], [236, 158]],
      bridge: ["j", "b", [126, 262], [118, 330], [116, 392]],
      ford: ["j", "b", [230, 214], [292, 252], [298, 330], [254, 398]],
    },
    ways: [{ down: ["road", "left", "bridge"], up: ["road", "left", "ford"], same: 2 }, { down: ["road", "right", "bridge"], up: ["road", "right", "ford"], same: 2 }],
    river: [[-20, 290], [120, 284], [200, 292], [296, 288], [380, 280]],
    sites: [[2, [[134, 112], [222, 88], [310, 168], [54, 174], [104, 212]]], [2, [[180, 240], [256, 190]]], [2, [[152, 348], [250, 344], [78, 334], [334, 378]]]],
    air: [[[330, -20], [330, 220]], [[30, -20], [30, 220]]],
    base: [180, 424], even: 98, pace: 112,
  },
];
