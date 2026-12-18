// 演示日历只计算本次页面的节点，不启动后台任务或发送通知。
function deadlineRows() {
  const events = [];
  const add = (s, date, what, to) => {
    if (date && !Number.isNaN(+date)) events.push({ id: s.id, at: date, what, to });
  };
  const monthAfter = (d) => {
    const t = new Date(d);
    t.setDate(1);
    t.setMonth(t.getMonth() + 2);
    t.setDate(0);
    t.setDate(Math.min(t.getDate(), d.getDate()));
    return t;
  };
  for (const s of submissions) {
    if (!editorJournals.includes(s.j)) continue;
    if (s.status === 'Files requested') {
      for (const n of [2, 4, 6])
        add(
          s,
          addDays(s.due, n),
          lang('补件提醒', 'Missing file reminder') + ' ' + n / 2 + '/3',
          lang('作者', 'Author'),
        );
      add(
        s,
        addDays(s.due, 6),
        lang('三次无回复后退回', 'Return after three unanswered reminders'),
        lang('编辑部', 'Office'),
      );
    }
    if (s.status === 'Revision required') {
      const minor = s.lastChoice === 'Minor revision',
        start = addDays(s.due, minor ? -14 : -30);
      for (const n of minor ? [7, 12] : [15, 25])
        add(s, addDays(start, n), lang('返修提醒', 'Revision reminder'), lang('作者', 'Author'));
      add(s, new Date(s.due), lang('返修到期', 'Revision due'), lang('作者', 'Author'));
    }
    if (!canInvite(s)) continue;
    for (const r of s.reviewers) {
      if (r.status === 'Invited') {
        const cutoff = new Date(r.date);
        add(
          s,
          r.invitedAt ? new Date(r.invitedAt + 48 * 3600000) : addDays(cutoff, -3),
          lang('邀约未回复 48 小时', '48 h without response'),
          r.name,
        );
        add(s, cutoff, lang('无回复则关闭邀请', 'Close unanswered invitation'), r.name);
      }
      if (['Accepted', 'Extension requested'].includes(r.status)) {
        for (const d of [-7, -2, 0])
          add(
            s,
            addDays(r.date, d),
            d
              ? lang('审稿提醒 · 提前 ', 'Review reminder · days left: ') + -d + (zh ? ' 天' : '')
              : lang('审稿到期', 'Report due'),
            r.name,
          );
        add(
          s,
          monthAfter(new Date(r.date)),
          lang('逾期一个月，仍未提交则取消', 'Cancel if still overdue after one month'),
          r.name,
        );
      }
    }
  }
  for (const p of production) {
    if (p.held || p.closed) continue;
    if (p.proof === 'Awaiting author')
      for (const n of [3, 5, 7])
        add(
          p,
          addDays(p.proofDue, n - 5),
          n === 7
            ? lang('校样未回复，交编辑处理', 'Unresolved proof: office review')
            : lang('校样提醒', 'Proof reminder'),
          lang('通讯作者', 'Corresponding author'),
        );
    if (cleared(p)) continue;
    for (const n of [-7, 1, 7, 15, 30])
      add(
        p,
        addDays(p.bill.due, n),
        n === 30
          ? lang('审核是否暂停出版', 'Check publication hold policy')
          : lang('账单到期提醒', 'Payment reminder'),
        lang('通讯作者', 'Corresponding author'),
      );
    for (let n = 7; n <= 56; n += 7)
      add(
        p,
        addDays(p.bill.due, 30 + n),
        lang('若暂停，提醒全体作者', 'If on hold, notify all authors'),
        lang('全体作者', 'All authors'),
      );
    add(
      p,
      addDays(p.bill.due, 90),
      lang('若暂停满 60 天仍无回复，转主编', 'If on hold 60 days without reply, escalate'),
      lang('主编', 'Editor-in-chief'),
    );
  }
  return events.sort((a, b) => a.at - b.at);
}
function schedulePage() {
  const list = deadlineRows(),
    ids = [...new Set(list.map((x) => x.id))];
  return (
    workTitle(
      lang('提醒日历', 'Reminder calendar'),
      '',
      lang(
        '按当前任务计算时间。日期只用于演示，不会自动发送邮件或改变稿件状态。',
        'Computed from current records. This preview does not send email or change status.',
      ),
    ) +
    `<div class="panel stack">${selectField(lang('按稿号查看', 'Filter by manuscript'), 'schedule-id', [['', lang('全部稿件', 'All manuscripts')], ...ids])}<div class="table-wrap"><table class="admin-table"><thead><tr>${[lang('日期', 'Date'), lang('稿号', 'Manuscript'), lang('计划节点', 'Event'), lang('对象', 'Recipient')].map((t) => '<th>' + t + '</th>').join('')}</tr></thead><tbody>${list.map((e) => `<tr data-schedule="${esc(e.id)}"><td>${iso(e.at)}</td><td>${esc(e.id)}</td><td>${esc(e.what)}</td><td>${esc(e.to)}</td></tr>`).join('')}</tbody></table></div></div>`
  );
}
function orderReviews(s) {
  return `<div class="panel review-review"><h3>Review summary · V${s.v}</h3><p>Quality: ${esc(s.quality)} · Original contribution: ${esc(s.originality)} · Language: ${esc(s.english)}</p><p>Willing to review again: ${esc(s.again)}</p>${s.co || s.transfer ? `<p>Editor only · ${esc([s.co, s.coemail, s.transfer].filter(Boolean).join(' · '))}</p>` : ''}</div>`;
}
