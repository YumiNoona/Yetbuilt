// Twenty residential bands traced against the matching morning and night renders.
const leftEdges = [154,186,221,255,288,323,358,392,425,461,494,529,561,595,628,661,693,724,757,791,830];
const cornerEdges = [92,143,183,221,258,294,331,368,405,442,478,512,548,584,619,652,688,722,757,790,829];
const rightEdges = [148,184,219,252,285,319,353,387,421,455,489,523,556,590,624,657,690,723,757,792,830];
const facade = {
  width:1536, height:1024, xs:[437,524,545,565,1105],
  edges:[leftEdges,cornerEdges.map((v,i)=>v+.23*(leftEdges[i]-v)),cornerEdges.map((v,i)=>v+.045*(leftEdges[i]-v)),cornerEdges,rightEdges]
};
