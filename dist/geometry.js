// Slab edges traced on the 1536 x 1024 exterior. The first edge is the roof.
const leftEdges = [153,191,225,260,294,328,362,395,428,462,494,527,559,592,624,657,689,721,754,787,821];
const cornerEdges = [84,136,175,213,250,287,324,360,396,432,468,503,539,574,610,645,680,715,751,787,821];
const rightEdges = [147,189,223,257,291,324,357,390,424,456,489,521,554,587,620,653,686,720,754,788,821];
const facade = {
  width:1536, height:1024, xs:[437,524,545,565,1105],
  edges:[leftEdges,cornerEdges.map((v,i)=>v+.23*(leftEdges[i]-v)),cornerEdges.map((v,i)=>v+.045*(leftEdges[i]-v)),cornerEdges,rightEdges]
};
