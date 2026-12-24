/**
 * Shared Contentful helpers for bikasb.com.np
 * Content type: myPersonalBlog
 * Required fields today: title, content (RichText)
 * Optional (add in Contentful for better UX): category, description, slug
 */
(function (global) {
  const SPACE_ID = 'd1c7q2jyz0do';
  const ACCESS_TOKEN = 'ULXUDAh4jQrf6fLuHPr9ec2G_K4fHk23gV3K8LEr-yk';
  const CONTENT_TYPE = 'myPersonalBlog';

  function getClient() {
    if (typeof contentful === 'undefined') {
      throw new Error('Contentful SDK not loaded. Include contentful.browser.min.js first.');
    }
    return contentful.createClient({ space: SPACE_ID, accessToken: ACCESS_TOKEN });
  }

  /** Convert Contentful Rich Text document to simple HTML */
  function richTextToHtml(doc) {
    if (!doc || !doc.content) return '';
    return doc.content.map(nodeToHtml).join('');
  }

  function nodeToHtml(node) {
    if (!node) return '';
    switch (node.nodeType) {
      case 'paragraph':
        return '<p>' + (node.content || []).map(nodeToHtml).join('') + '</p>';
      case 'heading-1':
        return '<h1>' + (node.content || []).map(nodeToHtml).join('') + '</h1>';
      case 'heading-2':
        return '<h2>' + (node.content || []).map(nodeToHtml).join('') + '</h2>';
      case 'heading-3':
        return '<h3>' + (node.content || []).map(nodeToHtml).join('') + '</h3>';
      case 'heading-4':
        return '<h4>' + (node.content || []).map(nodeToHtml).join('') + '</h4>';
      case 'heading-5':
        return '<h5>' + (node.content || []).map(nodeToHtml).join('') + '</h5>';
      case 'heading-6':
        return '<h6>' + (node.content || []).map(nodeToHtml).join('') + '</h6>';
      case 'unordered-list':
        return '<ul>' + (node.content || []).map(nodeToHtml).join('') + '</ul>';
      case 'ordered-list':
        return '<ol>' + (node.content || []).map(nodeToHtml).join('') + '</ol>';
      case 'list-item':
        return '<li>' + (node.content || []).map(nodeToHtml).join('') + '</li>';
      case 'blockquote':
        return '<blockquote>' + (node.content || []).map(nodeToHtml).join('') + '</blockquote>';
      case 'table':
        return '<div class="post-table-wrap" role="region" aria-label="Scrollable table" tabindex="0"><table class="post-table"><tbody>' +
          (node.content || []).map(nodeToHtml).join('') + '</tbody></table></div>';
      case 'table-row':
        return '<tr>' + (node.content || []).map(nodeToHtml).join('') + '</tr>';
      case 'table-header-cell':
        return '<th scope="col">' + (node.content || []).map(nodeToHtml).join('') + '</th>';
      case 'table-cell':
        return '<td>' + (node.content || []).map(nodeToHtml).join('') + '</td>';
      case 'hardBreak':
        return '<br/>';
      case 'hr':
        return '<hr/>';
      case 'text': {
        let t = escapeHtml(node.value || '');
        (node.marks || []).forEach(function (m) {
          if (m.type === 'bold') t = '<strong>' + t + '</strong>';
          if (m.type === 'italic') t = '<em>' + t + '</em>';
          if (m.type === 'underline') t = '<u>' + t + '</u>';
          if (m.type === 'code') t = '<code>' + t + '</code>';
        });
        return t;
      }
      case 'hyperlink': {
        const href = safeLink((node.data && node.data.uri) || '');
        return '<a href="' + escapeHtml(href || '#') + '"' +
          (isExternalLink(href) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
          (node.content || []).map(nodeToHtml).join('') + '</a>';
      }
      case 'entry-hyperlink':
      case 'resource-hyperlink':
        return (node.content || []).map(nodeToHtml).join('');
      case 'embedded-asset-block':
      case 'embedded-asset-inline': {
        const fields = node.data && node.data.target && node.data.target.fields;
        const file = fields && fields.file;
        const url = file && file.url ? safeLink(file.url) : '';
        if (!url) return '';
        const src = url.indexOf('//') === 0 ? 'https:' + url : url;
        const alt = (fields && fields.description) || (fields && fields.title) || 'Article image';
        const imageHtml = '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt) + '" loading="lazy">';
        return node.nodeType === 'embedded-asset-inline' ? imageHtml : '<figure class="post-figure">' + imageHtml +
          (fields && fields.title ? '<figcaption>' + escapeHtml(fields.title) + '</figcaption>' : '') + '</figure>';
      }
      default:
        return (node.content || []).map(nodeToHtml).join('');
    }
  }

  function safeLink(value) {
    const link = String(value || '').trim();
    if (/^(https?:|mailto:|tel:)/i.test(link)) return link;
    if (/^(\/|#|\?)/.test(link) && !/^\/\//.test(link)) return link;
    return '';
  }

  function isExternalLink(value) {
    return /^https?:\/\//i.test(String(value || ''));
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function plainTextFromRichText(doc, maxLen) {
    function walk(n) {
      if (!n) return '';
      if (n.nodeType === 'text') return n.value || '';
      return (n.content || []).map(walk).join('');
    }
    const text = walk(doc).replace(/\s+/g, ' ').trim();
    if (maxLen && text.length > maxLen) return text.slice(0, maxLen).trim() + '…';
    return text;
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) {
      return '';
    }
  }

  function normalizeEntry(item) {
    const f = item.fields || {};
    const title = f.title || 'Untitled';
    const description = f.description || plainTextFromRichText(f.content, 160);
    const category = f.category || 'Blog';
    const slug = f.slug || item.sys.id;
    return {
      id: item.sys.id,
      title: title,
      description: description,
      category: category,
      slug: slug,
      date: formatDate(item.sys.createdAt),
      createdAt: item.sys.createdAt,
      contentHtml: richTextToHtml(f.content),
      url: '/post.html?id=' + encodeURIComponent(item.sys.id)
    };
  }

  function fetchPosts(limit) {
    const client = getClient();
    const query = {
      content_type: CONTENT_TYPE,
      order: '-sys.createdAt',
      limit: limit || 20
    };
    return client.getEntries(query).then(function (res) {
      return (res.items || []).map(normalizeEntry);
    });
  }

  function fetchPostById(id) {
    const client = getClient();
    return client.getEntry(id).then(normalizeEntry);
  }

  global.BikashBlog = {
    fetchPosts: fetchPosts,
    fetchPostById: fetchPostById,
    richTextToHtml: richTextToHtml
  };
})(window);
