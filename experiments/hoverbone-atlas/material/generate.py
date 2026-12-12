import json
a=[]
for k in range(6):
 for side in [-1,1,0]:
  for j in range(2):
   if side:
    x=[.53,.58,.49,.62,.54,.47][k];axis=[1,0,-side*x];o=[side*.32,0,-.64]
   else:
    axis=[[0,1,.22],[0,1,.38],[0,1,.15],[.15,1,.37],[0,1,.05],[0,1,.55]][k];o=[0,-.04,-.8]
   a.append(dict(axis=axis,origin=o,amp=[.18,.27,.38,.12,.32,.23][k],phase=side*1.6+j*.67,scale=20,offset=[.2,1.43,-.28,.89,2.93,1.95][k]+3.14*j,rate=.31,group=side))
json.dump(a,open('pool.json','w'))
