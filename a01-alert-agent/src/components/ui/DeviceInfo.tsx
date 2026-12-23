import { Descriptions } from 'antd';
import CopyValue from '../CopyValue';

export default function DeviceInfo({
  name,
  model,
  sn,
  coordinates,
}: {
  name: string;
  model: string;
  sn: string;
  coordinates: string;
}) {
  return (
    <section className="device-info" aria-label={name}>
      <h4>{name}</h4>
      <Descriptions size="small" column={1} colon={false}>
        <Descriptions.Item label="型号">{model}</Descriptions.Item>
        <Descriptions.Item label="SN">
          <CopyValue value={sn} label={name + ' SN'} />
        </Descriptions.Item>
        <Descriptions.Item label="坐标">
          <CopyValue value={coordinates} label={name + '坐标'} />
        </Descriptions.Item>
      </Descriptions>
    </section>
  );
}
