import { inboxStatus, type Alarm } from '../mock/alertAgent';

// 告警状态与任务状态分开：打开详情不会启动处置。
export function alarmPresentation(a: Alarm) {
  const count = a.suspiciousTargets?.length ?? 0;
  const status = inboxStatus(a);
  const tone = a.completed ? 'success' : status === '待处理' ? 'warning' : 'info';
  if (a.completed)
    return {
      status,
      tone,
      kind: 'success',
      title: `告警已结束，结果：${a.completed.result}`,
      description: a.verification ? `人工核验：${a.verification.result}` : '未记录人工核验结论',
      action: '查看处置记录',
      prompt: '',
    };
  if (a.paused)
    return {
      status,
      tone,
      kind: 'warning',
      title: '任务已暂停',
      description: '',
      action: '查看任务进度',
      prompt: '',
    };
  if (a.verification)
    return {
      status,
      tone,
      kind: 'info',
      title: a.verification.result,
      description: '人工核验已记录，告警尚未结束。',
      action: '核对并结束告警',
      prompt: '结束这条告警',
    };
  if (count)
    return {
      status,
      tone,
      kind: 'warning',
      title: `发现 ${count} 条候选线索`,
      description: 'AI 识别结果，待人工核验。',
      action: '提交人工核验',
      prompt: '提交人工核验',
    };
  if (a.analysis === 'failed')
    return {
      status,
      tone,
      kind: 'error',
      title: '摄像头分析未成功',
      description: '当前未取得有效分析结果，不代表现场无异常。',
      action: a.camera
        ? '重新配置分析'
        : a.deviceAvailable
          ? '配置无人机现场查看'
          : '进入工作台查看',
      prompt: a.camera ? '开启周边摄像头分析' : a.deviceAvailable ? '指派无人机到现场' : '',
    };
  if (a.analysisStopReason === 'timeout')
    return {
      status,
      tone,
      kind: 'info',
      title: '实时分析已到期停止',
      description: '回溯与实时分析已完成，请人工核验或结束告警。',
      action: '提交人工核验',
      prompt: '提交人工核验',
    };
  if (a.analysis === 'running')
    return {
      status,
      tone,
      kind: 'info',
      title: '正在回溯并分析周边摄像头画面',
      description: '尚未收到线索，不代表现场无异常。',
      action: '查看分析结果',
      prompt: '',
    };
  return {
    status,
    tone,
    kind: 'info',
    title: '告警待核查',
    description: !a.camera && !a.deviceAvailable ? '当前无可用核查设备。' : '',
    action: a.camera
      ? '开启周边摄像头分析'
      : a.deviceAvailable
        ? '配置无人机现场查看'
        : '进入工作台查看',
    prompt: a.camera ? '开启周边摄像头分析' : a.deviceAvailable ? '指派无人机到现场' : '',
  };
}
