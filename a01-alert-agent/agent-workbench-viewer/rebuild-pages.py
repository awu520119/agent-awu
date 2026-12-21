"""Rebuild viewer pages from the latest source export. Run npm run export:html first."""
from pathlib import Path
import json
root=Path(__file__).resolve().parent
html=(root.parent/'dist/admin-share.html').read_text()
routes={'workbench':'/agent','tasks':'/agent?review=tasks','alerts':'/events','details':'/events','processing':'/events','agent-settings':'/agent?panel=config','appearance':'/agent?review=settings'}
clicks={'details':'详情','processing':'去处理'}
for group in json.loads((root/'nav.manual.json').read_text())['tree']:
 for page in group['children']:
  key=page['id']; route=routes[key]
  doc=Path(page['mdPath'])
  (root/doc).write_bytes((root.parent/'docs/prd'/doc.name).read_bytes())
  boot='<script>window.__PROTOTYPE_INITIAL_ROUTE__='+json.dumps('#'+route)+';location.hash=window.__PROTOTYPE_INITIAL_ROUTE__;</script>'
  if key in ['workbench','details','tasks','processing']:
   fixture={'active':'viewer-new','reportCount':0,'alarms':{},'chats':[{'id':'viewer-new','title':'新对话','messages':[]}]}
   if key=='workbench':
    boot+='<script>localStorage.setItem("a01-alert-agent-sidebar-collapsed","false");</script>'
    for alarm_id,title,at,question,answer in [
     ('AL-003','展览中心西广场告警','14:18','展览中心西广场的告警是什么时候发生的？','告警 AL-003 发生于 14:16，侦测设备为西广场站。'),
     ('AL-002','北侧停车场分析进度','14:15','体育馆北侧停车场的分析进度如何？','告警 AL-002 已关联实时分析任务 AN-021，正在分析摄像头画面。'),
     ('AL-001','体育馆东门目标坐标','14:07','查看体育馆东门的目标坐标','告警 AL-001 的目标经度为 120.1680，纬度为 30.2473。'),
    ]:
     fixture['chats'].append({'id':'history-'+alarm_id,'title':title,'alarmId':alarm_id,'messages':[
      {'id':alarm_id+'-question','role':'user','at':at,'text':question},
      {'id':alarm_id+'-answer','role':'agent','at':at,'text':answer},
     ]})
   if key=='details':
    alarm=json.loads((root/'review-fixtures.json').read_text())['details']
    fixture['alarms']={alarm['id']:alarm}
   else:
    # restore() requires at least one alarm; it merges the remaining source fixtures.
    fixture['alarms']={'AL-001':{'id':'AL-001','area':'体育馆','place':'东门','at':'14:05','source':'侦测设备 东门站','coordinates':'120.1680, 30.2473','analysis':'idle','camera':'东门广场 CAM-03','flight':'idle','deviceAvailable':True}}
   boot+='<script>localStorage.setItem("a01-alert-agent-v3",'+json.dumps(json.dumps(fixture,ensure_ascii=False)) +');</script>'
  if key in clicks:
   boot+='<script>const observer=new MutationObserver(()=>{const button=[...document.querySelectorAll(`[data-row-key="AL-001"] button`)].find(x=>x.textContent.replace(/\\s/g,"")==='+json.dumps(clicks[key])+');if(button){observer.disconnect();button.click();}});observer.observe(document.documentElement,{childList:true,subtree:true});</script>'
  locked=key in ['agent-settings','appearance','tasks','details']
  style='.module-rail,.app-sider{display:none!important}'
  if key=='workbench':
   style+='.agent-workbench{padding-left:0!important}'
  if key=='processing':
   style+='.chat-sidebar,.sidebar-resizer,.open-sidebar{display:none!important}.agent-workbench{--sidebar-width:0px!important}'
  if locked:
   style+='#root{visibility:hidden!important}.ant-modal-root,.ant-drawer{visibility:visible!important}.ant-modal-close,.ant-drawer-close{display:none!important}.ant-modal-mask,.ant-drawer-mask{pointer-events:none!important}'
  if key=='details':
   style+='.evidence-drawer-mode{visibility:visible!important}.evidence-drawer-backdrop,[aria-label="关闭告警详情"]{display:none!important}'
  guard="""<script>
  document.addEventListener('click',function(e){
   if(LOCKED&&e.target.matches('.ant-modal-wrap,.ant-modal-mask,.ant-drawer-mask')){e.preventDefault();e.stopImmediatePropagation();return;}
   const target=e.target.closest('a,button');
   if(!target)return;
   const label=target.textContent.replace(/\\s/g,'');
   const locked=LOCKED;
   const leave=target.matches('.module-rail button,.job-link,.job-chat-link,.job-action')||target.tagName==='A'&&target.getAttribute('href');
   const close=locked&&(target.matches('.ant-modal-close,.ant-drawer-close,[aria-label="关闭告警详情"]')||target.closest('.ant-modal-footer'));
   if(leave||close){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.addEventListener('keydown',function(e){if(LOCKED&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}},true);
  </script>""".replace('LOCKED','true' if locked else 'false')
  result=html.replace('</head>','<style>'+style+'</style></head>',1).replace('<body>','<body>'+boot+guard,1)
  (root/page['htmlPath']).write_text(result)
