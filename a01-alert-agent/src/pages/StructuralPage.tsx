import { useState } from 'react';
import { App, Button, Checkbox, DatePicker, Empty, InputNumber, Select, Table, Tabs } from 'antd';
import CompactSearch from '../components/ui/CompactSearch';
import PageCard from '../components/ui/PageCard';
import StatusTag from '../components/ui/StatusTag';

import { useTablePagination } from '../components/ui/useTablePagination';
import { useTableScroll } from '../components/ui/useTableScroll';
import dayjs from 'dayjs';
import { events, eventTime } from '../mock/eventDetails';
import { alarmLabel, drones, inboxStatus, type Alarm, type DemoState } from '../mock/alertAgent';
import './structural-page.css';

const groups = ['全部', '待处理', '处理中', '已结束'];

function AnalysisOptions({
  alarm,
  onChange,
}: {
  alarm: Alarm;
  onChange: (values: { analysis: boolean; radius: number }) => void;
}) {
  const [analysis, setAnalysis] = useState(!!alarm.camera);
  const [radius, setRadius] = useState(300);
  return (
    <>
      <div className="inbox-start-option">
        <Checkbox
          checked={analysis}
          disabled={!alarm.camera}
          onChange={(event) => {
            const next = event.target.checked;
            setAnalysis(next);
            onChange({ analysis: next, radius });
          }}
        >
          <span className="inbox-start-option-copy">
            <strong>周边监控分析</strong>
            <small>
              {alarm.camera ? '分析周边摄像头画面，获取现场线索。' : '当前没有可用摄像头。'}
            </small>
          </span>
        </Checkbox>
      </div>
      <div className="inbox-start-radius">
        <label htmlFor={`radius-${alarm.id}`}>分析半径</label>
        <InputNumber
          id={`radius-${alarm.id}`}
          min={50}
          max={2000}
          value={radius}
          disabled={!analysis}
          onChange={(value) => {
            const next = Number(value) || 300;
            setRadius(next);
            onChange({ analysis, radius: next });
          }}
        />
        <span>米，覆盖 {alarm.camera ? '3' : '0'} 路摄像头</span>
      </div>
    </>
  );
}

function FlightOptions({
  available,
  onChange,
}: {
  available: boolean;
  onChange: (values: { flight: boolean; drone: string; height: number }) => void;
}) {
  const [flight, setFlight] = useState(false);
  const [drone, setDrone] = useState(drones[0] ?? '');
  const [height, setHeight] = useState(80);
  return (
    <>
      <div className="inbox-start-option">
        <Checkbox
          disabled={!available}
          checked={flight}
          onChange={(event) => {
            const next = event.target.checked;
            setFlight(next);
            onChange({ flight: next, drone, height });
          }}
        >
          <span className="inbox-start-option-copy">
            <strong>无人机现场查看</strong>
            <small>{available ? '指派无人机前往告警位置。' : '当前没有可用无人机。'}</small>
          </span>
        </Checkbox>
      </div>
      {flight && (
        <div className="inbox-start-flight">
          <Select
            aria-label="选择无人机"
            value={drone}
            options={drones.map((d) => ({ value: d, label: d }))}
            onChange={(value) => {
              setDrone(value);
              onChange({ flight, drone: value, height });
            }}
          />
          <InputNumber
            aria-label="飞行高度"
            min={1}
            max={500}
            value={height}
            onChange={(value) => {
              const next = Number(value) || 80;
              setHeight(next);
              onChange({ flight, drone, height: next });
            }}
          />
          <span>米</span>
        </div>
      )}
    </>
  );
}

export function AlarmInbox({
  state,
  selectedId,
  onDetails,
  onContinue,
  onStart,
}: {
  state: DemoState;
  selectedId?: string;
  onDetails: (id: string, history?: boolean) => void;
  onContinue: (id: string) => void;
  onStart: (
    id: string,
    options: { analysis: boolean; radius: number; flight: boolean; drone: string; height: number },
  ) => void;
}) {
  const { modal } = App.useApp();
  const [status, setStatus] = useState('全部');
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [range, setRange] = useState<string[]>([]);
  const tableScroll = useTableScroll();
  const all = Object.values(state.alarms).filter((a) => !a.hidden);
  const filtered = all.filter((a) => {
    const source = events.find((e) => e.id === a.id);
    const text = [
      a.id,
      a.area,
      a.place,
      a.coordinates,
      a.source,
      a.identifier,
      source?.droneName,
      source?.droneSn,
    ]
      .join(' ')
      .toLowerCase();
    return (
      (status === '全部' || inboxStatus(a) === status) &&
      (!submittedQuery || text.includes(submittedQuery.toLowerCase())) &&
      (!range[0] || eventTime(a) >= range[0]) &&
      (!range[1] || eventTime(a) <= range[1])
    );
  });
  const { pagination, resetPage } = useTablePagination(filtered.length);
  const latest = [...all].sort((a, b) => eventTime(b).localeCompare(eventTime(a)))[0];
  function reset() {
    setQuery('');
    setSubmittedQuery('');
    setRange([]);
    setStatus('全部');
    resetPage();
  }
  return (
    <main className="structural-shell" aria-label="告警列表">
      <div className="inbox-main" ref={tableScroll.ref}>
        <PageCard list className="inbox-card">
          <Tabs
            className="inbox-status-tabs"
            activeKey={status}
            onChange={(s) => {
              setStatus(s);
              resetPage();
            }}
            items={groups.map((key) => ({
              key,
              label: (
                <span>
                  {key}
                  <b>
                    {key === '全部' ? all.length : all.filter((a) => inboxStatus(a) === key).length}
                  </b>
                </span>
              ),
            }))}
          />
          <div className="inbox-filters">
            <CompactSearch
              placeholder="编号、地点或设备"
              value={query}
              onChange={setQuery}
              onSearch={() => {
                setSubmittedQuery(query.trim());
                resetPage();
              }}
            />
            <DatePicker.RangePicker
              aria-label="告警发生时间范围"
              value={range.length === 2 ? [dayjs(range[0]), dayjs(range[1])] : null}
              showTime={{ format: 'HH:mm' }}
              format="YYYY-MM-DD HH:mm"
              defaultPickerValue={[
                dayjs(latest ? eventTime(latest) : undefined),
                dayjs(latest ? eventTime(latest) : undefined).add(1, 'month'),
              ]}
              placeholder={['开始时间', '结束时间']}
              onChange={(_, values) => {
                setRange(values[0] && values[1] ? values : []);
                resetPage();
              }}
            />
            <Button type="link" onClick={reset}>
              重置
            </Button>
          </div>
          <Table<Alarm>
            pagination={pagination}
            rowKey="id"
            scroll={{ x: 1128, y: tableScroll.y }}
            rowClassName={(a) => (a.id === selectedId ? 'inbox-selected-row' : '')}
            dataSource={filtered}
            locale={{
              emptyText: (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无符合条件的告警" />
              ),
            }}
            onRow={(a) => ({ onClick: () => onDetails(a.id) })}
            columns={[
              {
                title: '告警编号',
                dataIndex: 'id',
                width: 110,
                render: (id: string, a) => (
                  <button
                    className="event-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDetails(a.id);
                    }}
                  >
                    <strong>{id}</strong>
                  </button>
                ),
              },
              {
                title: '告警时间',
                width: 160,
                sorter: (a, b) => eventTime(a).localeCompare(eventTime(b)),
                render: (_, a) => <time title={eventTime(a)}>{eventTime(a)}</time>,
              },
              {
                title: '告警无人机',
                width: 212,
                render: (_, a) => {
                  const source = events.find((e) => e.id === a.id);
                  return (
                    <div>
                      <strong>{source?.droneName || '未识别'}</strong>
                      <small>坐标 {a.coordinates || '待补充'}</small>
                      <small>SN {source?.droneSn || '待补充'}</small>
                    </div>
                  );
                },
              },
              {
                title: '遥控器',
                width: 224,
                render: (_, a) => {
                  const source = events.find((e) => e.id === a.id);
                  return (
                    <div>
                      <strong>{source?.remoteModel || '未识别'}</strong>
                      <small>坐标 {source?.remoteCoordinates || '待补充'}</small>
                      <small>SN {source?.remoteSn || '待补充'}</small>
                    </div>
                  );
                },
              },
              {
                title: '状态',
                width: 102,
                render: (_, a) => (
                  <StatusTag value={inboxStatus(a)} data-state={inboxStatus(a)}>
                    {inboxStatus(a)}
                  </StatusTag>
                ),
              },
              {
                title: '操作',
                fixed: 'right',
                width: 160,
                render: (_, a) => (
                  <div className="inbox-row-actions">
                    <Button
                      type="link"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDetails(a.id);
                      }}
                    >
                      详情
                    </Button>
                    {a.completed ? (
                      <Button
                        type="link"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDetails(a.id, true);
                        }}
                      >
                        查看记录
                      </Button>
                    ) : (
                      <Button
                        type="link"
                        onClick={(e) => {
                          e.stopPropagation();
                          onContinue(a.id);
                        }}
                      >
                        {inboxStatus(a) === '处理中' ? '继续处理' : '去处理'}
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </PageCard>
      </div>
    </main>
  );
  function openStart(a: Alarm) {
    let analysis = !!a.camera;
    let flight = false;
    let radius = 300;
    let drone = drones[0] ?? '';
    let height = 80;
    modal.confirm({
      className: 'agent-action-modal',
      title: `处理告警 ${a.id}`,
      icon: null,
      width: 520,
      content: (
        <div className="inbox-start-form">
          <div className="inbox-start-context">
            <strong>{alarmLabel(a)}</strong>
            <span>
              {a.id}，{a.at}
            </span>
            <small>{`坐标 ${a.coordinates.split(',')[0]}，${a.coordinates.split(',')[1]}`}</small>
          </div>
          <section className="inbox-start-options" aria-label="处理选项">
            <h3>选择处理方式</h3>
            <AnalysisOptions
              alarm={a}
              onChange={(values) => {
                analysis = values.analysis;
                radius = values.radius;
              }}
            />
            <FlightOptions
              available={!!a.deviceAvailable}
              onChange={(values) => {
                flight = values.flight;
                drone = values.drone;
                height = values.height;
              }}
            />
          </section>
          <p className="inbox-start-note">确认后将进入 Agent 工作台并提交所选任务。</p>
        </div>
      ),
      okText: '确认处理',
      cancelText: '取消',
      onOk: () => onStart(a.id, { analysis, radius, flight, drone, height }),
    });
  }
}
