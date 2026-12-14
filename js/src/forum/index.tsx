import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import DiscussionListItem from 'flarum/forum/components/DiscussionListItem';

import installShell from './shell';
import installIndexPage from './indexPage';
import installRows from './rows';
import installDiscussionPage from './discussionPage';
import registerWidgets from './widgets';
import { bootVisits } from './visits';

app.initializers.add(
  'ernestdefoe-concourse',
  () => {
    bootVisits();
    installShell();
    installIndexPage();
    installRows();
    installDiscussionPage();
    registerWidgets();

    extend(DiscussionListItem.prototype, 'infoItems', function (this: any, items) {
      const discussion = this.attrs.discussion;
      let excerpt = discussion.attribute('concourseExcerpt');

      if (excerpt) {
        items.add('excerpt', m('div', { className: 'ConcourseExcerpt' }, excerpt + '...'), 50);
      } else {
        if (!discussion._fetchingExcerpt) {
          discussion._fetchingExcerpt = true;
          fetch(app.forum.attribute('apiUrl') + '/discussions/' + discussion.id())
            .then(res => res.json())
            .then(data => {
              const firstPostRel = data.data.relationships.firstPost.data;
              const post = data.included?.find((i: any) => i.type === 'posts' && i.id === firstPostRel.id);
              if (post && post.attributes.contentHtml) {
                // contentHtml is already rendered by the formatter, so BBCode
                // tags have become real HTML. Decode entities before stripping
                // so &amp; / &lt; don't show up as text in the preview.
                let text = post.attributes.contentHtml
                  .replace(/<[^>]+>/g, '')
                  .replace(/&amp;/g, '&')
                  .replace(/&lt;/g, '<')
                  .replace(/&gt;/g, '>')
                  .replace(/&quot;/g, '"')
                  .replace(/&#39;/g, "'")
                  .replace(/\s+/g, ' ')
                  .trim();
                discussion.pushAttributes({ concourseExcerpt: text.substring(0, 150) });
                m.redraw();
              }
            })
            .finally(() => { discussion._fetchingExcerpt = false; });
        }
      }
    });
  },
  -100
);