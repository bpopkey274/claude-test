// 32x32 pictures for the pixel style, by "kind:id". Each line is one shape; later lines draw on top.
//   bg #colour                     fill everything
//   r #colour x y w h              rectangle
//   o #colour cx cy rx ry          ellipse
//   p #colour x,y x,y x,y ...      polygon
// The scene to draw is the item's `scene` in the content files. See docs/art.md.
export const PICTURES = {
  'board:scapegoat': `
bg #d98a5b
r #b96c40 0 26 32 6
p #7a6a52 11,8 8,1 6,1 7,6 9,10
p #7a6a52 21,8 24,1 26,1 25,6 23,10
o #e9e4d8 5 12 4 2
o #e9e4d8 27 12 4 2
o #fffdf5 16 11 6 6
o #fffdf5 16 16 4 5
r #e8b830 11 9 4 3
r #e8b830 18 9 4 3
r #111111 11 10 4 1
r #111111 18 10 4 1
r #5a4a44 14 18 1 1
r #5a4a44 17 18 1 1
p #d8d0bd 14,21 18,21 16,26
p #59606e 4,32 6,25 12,22 20,22 26,25 28,32
p #ffffff 13,22 19,22 16,27
r #a8743d 8 25 16 7
r #8a5a2b 8 25 16 1
r #3fa34d 11 20 2 5
o #55c667 12 20 2.5 2
r #ffffff 18 22 4 3
r #4a76d4 19 23 2 1`,
  'event:scandal': `
bg #4c3a78
r #3a2b60 0 25 32 7
o #f4f1e4 16 10 8 8
r #f4f1e4 11 15 10 5
o #1a1430 12.5 10 2.3 2.6
o #1a1430 19.5 10 2.3 2.6
p #1a1430 16,12 17.5,15 14.5,15
r #1a1430 12 17 8 1
r #1a1430 13 16 1 3
r #1a1430 16 16 1 3
r #1a1430 19 16 1 3
r #f4f1e4 15 20 2 11
r #f4f1e4 8 22 16 2
r #f4f1e4 10 25 12 1
r #f4f1e4 10 27 12 1
r #f4f1e4 11 29 10 1
r #f4f1e4 7 22 2 9
r #f4f1e4 23 22 2 9
p #ff5c78 10,21 12,21 17,27 15,27
p #ff5c78 22,21 20,21 15,27 17,27
r #ffffff 13 26 7 6
r #4a76d4 13 26 7 2
r #222222 14 29 2 2
r #888888 17 29 2 1`,
  'move:crunch': `
bg #23304f
r #7a4a2c 0 25 32 7
r #5f371f 0 25 32 1
o #ff7a2e 4 11 3 4
o #ffe05c 4 12 1.6 2.4
o #ff7a2e 28 11 3 4
o #ffe05c 28 12 1.6 2.4
r #222222 4 15 3 1
r #222222 26 15 3 1
r #fff3d6 6 12 20 9
r #e6d3a8 6 19 20 2
r #fff3d6 7 21 2 3
r #fff3d6 22 21 2 2
r #111111 11 14 3 1
r #111111 18 14 3 1
r #8d7ab0 11 15 3 1
r #8d7ab0 18 15 3 1
r #111111 14 18 4 1
p #d6213f 15,20 17,20 18,26 16,28 14,26
r #ffffff 24 22 5 5
r #ffffff 29 23 1 3
r #6b3d20 25 22 3 1`,
};
