export const articles = [
  {
    id: 'KB-021',
    title: '差旅报销提交指南',
    snippet: '出差结束后 10 个工作日内提交。准备出差审批单、发票和行程单。',
    detail:
      '在财务系统选择「差旅报销」，关联已通过的出差审批单，再上传发票和行程单。提交后可在「我的报销」查看审批进度。',
    keywords: /差旅|出差|报销|发票/,
  },
  {
    id: 'KB-036',
    title: '知识库访问权限',
    snippet: '首次访问项目知识库时，请向空间管理员申请成员权限。',
    detail:
      '在空间首页选择「申请加入」，填写所在团队与访问用途。管理员通过后，即可按角色查看或维护文档。',
    keywords: /知识库|空间|加入|权限/,
  },
] as const;

export type Article = (typeof articles)[number];
export type Reply = { text: string; article?: Article };
export type Exchange = { question: string; reply: Reply };
export type Thread = { id: number; exchanges: Exchange[] };

export const starters = ['出差后多久要提交报销？', '如何申请知识库访问权限？'];

export function respond(question: string): Reply {
  const article = articles.find((item) => item.keywords.test(question));
  return article
    ? { text: article.snippet, article }
    : { text: '暂未找到相关资料。请换一个关键词，比如差旅报销或知识库权限。' };
}
