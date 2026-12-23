export const events = [
  {
    id: 'AL-001',
    name: '低空目标入侵告警',
    place: '体育馆，东门',
    source: '侦测设备，东门站',
    status: '未处置',
    time: '2026-12-16 14:05:22',
    droneName: 'DJI Mavic 3T',
    droneSn: '1581F6QEC23A9',
    remoteCoordinates: '120.1676, 30.2479',
    remoteModel: 'DJI RC Pro',
    remoteSn: 'RC-PRO-240118',
    coordinate: '116.397128, 39.916527',
    rawEvent: '{"target_type":"UAV","confidence":0.96,"altitude":86,"speed":12.4}',
    relatedTask: 'AN-020，告警核查任务，待人工',
    disposalRecords: [],
  },
  {
    id: 'AL-002',
    name: '低空目标入侵告警',
    place: '体育馆，北侧停车场',
    source: '侦测设备，北侧站',
    status: '处置中',
    time: '2026-12-16 14:12:08',
    droneName: 'Autel EVO II Pro',
    droneSn: 'AU2P-2024-0816',
    remoteCoordinates: '120.1670, 30.2485',
    remoteModel: 'Autel Smart Controller SE',
    remoteSn: 'ASC-SE-240622',
    coordinate: '116.399842, 39.918104',
    rawEvent: '{"target_type":"UAV","confidence":0.91,"altitude":112,"speed":8.7}',
    relatedTask: 'AN-021，告警核查任务，已完成',
    disposalRecords: ['14:28 值班员接收告警，正在核查目标轨迹'],
  },
  {
    id: 'AL-003',
    name: '低空目标入侵告警',
    place: '展览中心，西广场',
    source: '侦测设备，西广场站',
    status: '未处置',
    time: '2026-12-16 14:16:41',
    droneName: 'DJI Mini 4 Pro',
    droneSn: 'MINI4P-2024-0316',
    remoteCoordinates: '116.3918, 39.9148',
    remoteModel: 'DJI RC 2',
    remoteSn: 'RC2-240316',
    coordinate: '116.392614, 39.914238',
    rawEvent: '{"target_type":"UAV","confidence":0.73,"altitude":64,"speed":18.2}',
    relatedTask: '未创建分析任务',
    disposalRecords: [],
  },
  {
    id: 'AL-004',
    name: '低空目标入侵告警',
    place: '展览中心，南广场',
    source: '侦测设备，南广场站',
    status: '处置中',
    time: '2026-12-16 13:52:18',
    droneName: 'DJI Matrice 30T',
    droneSn: 'DJI-M30T-0328',
    remoteCoordinates: '116.3948, 39.9131',
    remoteModel: 'DJI RC Plus',
    remoteSn: 'RC-PLUS-230907',
    coordinate: '116.394221, 39.913602',
    rawEvent: '{"target_type":"UAV","confidence":0.88,"altitude":98,"speed":10.6}',
    relatedTask: 'AN-017，现场查看任务，已暂停',
    disposalRecords: ['13:55 值班员发起无人机现场查看，任务已暂停等待继续'],
  },
  {
    id: 'AL-005',
    name: '低空目标入侵告警',
    place: '体育馆，西门',
    source: '侦测设备，西门站',
    status: '已处置',
    time: '2026-12-16 12:28:44',
    droneName: 'Autel EVO Max 4T',
    droneSn: 'AEM4T-2025-0122',
    remoteCoordinates: '116.1653, 30.2495',
    remoteModel: 'Autel Smart Controller V3',
    remoteSn: 'ASC-V3-250122',
    coordinate: '116.165821, 30.249102',
    rawEvent: '{"target_type":"UAV","confidence":0.97,"altitude":72,"speed":5.1}',
    relatedTask: 'AN-018，摄像头实时分析，已完成',
    disposalRecords: [
      '12:28:44 接收告警',
      '12:29 启动实时分析 AN-018',
      '12:31:20 西门广场 CAM-02 产生 1 条候选线索',
      '12:36 告警以误报结束，已归档',
      '12:37 摄像头分析资源已释放',
    ],
  },
  {
    id: 'AL-006',
    name: '低空目标入侵告警',
    place: '机场外围，东北侧',
    source: '侦测设备，东北侧站',
    status: '处置中',
    time: '2026-12-16 10:21:00',
    droneName: 'DJI Air 3S',
    droneSn: 'AIR3S-2025-0606',
    remoteCoordinates: '116.3954, 39.9117',
    remoteModel: 'DJI RC 2',
    remoteSn: 'RC2-250606',
    coordinate: '116.395, 39.912',
    rawEvent: '{"target_type":"UAV","confidence":0.89,"altitude":120,"speed":9.6}',
    relatedTask: 'AN-019，现场查看任务，已完成',
    disposalRecords: ['10:21 接收告警', '10:24 无人机到达现场并回传画面'],
  },
];

/** 固定样例与动态上报告警统一提供完整的目标设备信息。 */
export function deviceDetailsFor(alarm: { id: string }) {
  const found = events.find((event) => event.id === alarm.id);
  if (found) return found;
  const suffix = alarm.id.replace(/^AL-/, '');
  return {
    droneName: 'DJI Mavic 3T',
    droneSn: `M3T-2026-${suffix}`,
    remoteModel: 'DJI RC Pro',
    remoteSn: `RC-PRO-2026-${suffix}`,
  };
}

/** 任何告警都带经纬度；设备上报的新告警按目标坐标派生遥控器坐标。 */
export function remoteCoordinatesFor(alarm: { id: string; coordinates: string }) {
  const found = events.find((e) => e.id === alarm.id);
  if (found) return found.remoteCoordinates;
  const [lon, lat] = alarm.coordinates.split(',').map((part) => Number(part.trim()));
  if (Number.isFinite(lon) && Number.isFinite(lat))
    return `${(lon + 0.0004).toFixed(4)}, ${(lat - 0.0003).toFixed(4)}`;
  return alarm.coordinates;
}

export function localDate(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function eventTime(a: { id: string; at: string; date?: string }) {
  if (a.date) return a.date + ' ' + a.at;
  return events.find((e) => e.id === a.id)?.time.slice(0, 16) ?? '2026-12-16 ' + a.at;
}
