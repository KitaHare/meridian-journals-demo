// 移动端展示页：手机框内嵌真实页面（同一文件 + 路由），每个手机框都可直接操作。
// 每个框是独立的演示会话，互不共享状态。
const phoneScreens = {
  site: [
    ['', '出版机构首页', ['全站搜索与学科入口', '推荐期刊、最新论文', '菜单收起为右上角按钮']],
    [
      'journal/1',
      '单本期刊主页',
      ['简介、编委、卷期归档', '投稿指南与出版政策', 'Submit manuscript 带入期刊'],
    ],
    [
      'articles?q=thermal',
      '论文检索',
      ['按标题、作者、关键词、DOI 搜索', '按期刊、年份、类型筛选', '分页浏览'],
    ],
    [
      'article/1',
      '文章详情',
      ['公开元数据、摘要、DOI 复制', '正式 PDF 在线阅读与下载', '引用格式、文件问题反馈'],
    ],
    ['authors/instructions', '作者须知栏目', ['投稿须知、格式要求', '审稿流程、出版规则', '开放获取与费用']],
  ],
  desk: [
    ['desk/author', '作者', ['查看本人稿件进度', '已签发决定与作者可见意见', '补件：填写说明并上传一份附件']],
    [
      'desk/author/guidelines/1',
      '作者指南',
      ['先选期刊，再看该刊投稿要求', '格式要求、出版政策分栏查看', '下载模板，直接进入投稿'],
    ],
    [
      'review/nd028-review',
      '审稿页',
      ['从邮件链接打开，不用登录', '上方看稿件，下方填评审表', '自动保存草稿，提交后锁定'],
    ],
    [
      'desk/reviewer',
      '审稿专家',
      ['接受或拒绝邀请', '阅读授权 PDF，填写三类意见', '保存草稿、正式提交；附件在 PC 上传'],
    ],
    [
      'invitation/nd033-sl',
      '审稿邀请链接',
      ['从邮件选择接受、拒绝或暂无时间', '在确认页确认，不用登录', '首次接受即获得审稿人身份'],
    ],
    ['desk/editor', '责任编辑', ['当日数据、处理数量与趋势', '稿件组合查询', '审稿进度与催审']],
    ['desk/production', '出版人员', ['按权限查看录用稿件', '查看出版与同步进度', '预览与发布在 PC 端完成']],
  ],
};
function mobilePage() {
  const base = (location.pathname.split('/').pop() || 'index.html') + '#/';
  const frame = ([path, title, points]) =>
    `<figure class="phone-frame"><div class="device"><span class="speaker"></span><iframe src="${esc(base + path)}" title="${esc(title)}" loading="lazy"></iframe></div><figcaption><div class="between"><b>${esc(title)}</b><a class="link" href="${esc(base + path)}" target="_blank" rel="noopener">新窗口 ${jump}</a></div><ul>${points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></figcaption></figure>`;
  return `<div class="design mshow"><header class="wrap between">${link('', mark, 'brand')}<div class="row">${link('', '期刊官网 ' + jump)}${link('admin', '官网管理端 ' + jump)}${link('submission', '投审稿系统 ' + jump)}${link('office', '投审稿系统管理 ' + jump)}</div></header>
 <div class="spec-hero"><div class="wrap"><span class="eyebrow">MERIDIAN SCIENTIFIC PRESS &nbsp; / &nbsp; MOBILE</span><h1>移动端展示</h1><p>期刊官网读者端在手机上提供完整功能；投审稿系统手机端支持进度查看、作者补件、专家在线评审和编辑催审。每个手机框都是可操作的实时页面，宽度 375 px。</p></div></div>
 <main class="wrap"><h2>01　期刊官网 · 读者端（全功能）</h2><p>浏览文章与下载正式 PDF 无需登录。导航收起到右上角菜单，筛选和目录改为纵向排列。</p><div class="phones">${phoneScreens.site.map(frame).join('')}</div>
 <h2>02　投审稿系统 · 手机端（部分功能）</h2><p>每个手机框的演示数据相互独立，未接入真实账号与跨设备同步。点右上角 <b>Workspace</b> 可在框内切换角色。</p><div class="phones">${phoneScreens.desk.map(frame).join('')}</div>
 <h2>03　仅在 PC 端完成</h2><div class="pc-only">${[
   ['投审稿系统', '完整投稿、正式返修、初审分稿、邀请专家、草拟与签发决定'],
   ['责任编辑', '编辑端投稿、参考文献核对、特刊、排期、期刊主页和刊物人员'],
   ['出版', '官网效果预览、确认发布、卷期维护、更正与撤回'],
   ['管理后台', '官网管理端和投审稿系统管理，均为中英双语；候选库 CSV 导出'],
 ]
   .map(([t, d]) => `<div class="panel">${icon('Monitor', 20)}<b>${t}</b><p>${d}</p></div>`)
   .join('')}</div><p class="muted">手机端遇到上述操作时，页面会提示“请在桌面端完成”。</p></main></div>`;
}
