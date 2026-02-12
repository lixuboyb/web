// 链接管理应用 - 升级版
class LinkVault {
    constructor() {
        this.links = this.loadLinks();
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.searchQuery = '';
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.render();
    }

    cacheElements() {
        this.form = document.getElementById('linkForm');
        this.titleInput = document.getElementById('linkTitle');
        this.urlInput = document.getElementById('linkUrl');
        this.categorySelect = document.getElementById('linkCategory');
        this.tagsInput = document.getElementById('linkTags');
        this.linksContainer = document.getElementById('linksContainer');
        this.emptyState = document.getElementById('emptyState');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.searchInput = document.getElementById('searchInput');
        this.sortSelect = document.getElementById('sortSelect');
        this.exportBtn = document.getElementById('exportBtn');
        this.importBtn = document.getElementById('importBtn');
        this.fileInput = document.getElementById('fileInput');
        this.editModal = document.getElementById('editModal');
        this.closeModalBtn = document.getElementById('closeModal');
        this.cancelEditBtn = document.getElementById('cancelEdit');
        this.editForm = document.getElementById('editForm');
        this.toast = document.getElementById('toast');

        // 统计元素
        this.totalLinksEl = document.getElementById('totalLinks');
        this.totalCategoriesEl = document.getElementById('totalCategories');
        this.todayAddedEl = document.getElementById('todayAdded');
    }

    bindEvents() {
        // 表单提交
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addLink();
        });

        // 过滤按钮
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentFilter = btn.dataset.category;
                this.updateFilterButtons();
                this.render();
            });
        });

        // 搜索
        this.searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.render();
        });

        // 排序
        this.sortSelect.addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.render();
        });

        // 导出
        this.exportBtn.addEventListener('click', () => this.exportData());

        // 导入
        this.importBtn.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.importData(e));

        // 编辑模态框
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        this.cancelEditBtn.addEventListener('click', () => this.closeModal());
        this.editForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEdit();
        });

        // 点击模态框外部关闭
        this.editModal.addEventListener('click', (e) => {
            if (e.target === this.editModal) this.closeModal();
        });

        // ESC键关闭模态框
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    addLink() {
        const title = this.titleInput.value.trim();
        const url = this.urlInput.value.trim();
        const category = this.categorySelect.value;
        const tags = this.tagsInput.value.trim();

        if (!title || !url) return;

        // 验证URL格式
        let formattedUrl = url;
        if (!url.match(/^https?:\/\//i)) {
            formattedUrl = 'https://' + url;
        }

        const link = {
            id: Date.now(),
            title,
            url: formattedUrl,
            category,
            tags: tags ? tags.split(',').map(t => t.trim()).filter(t => t) : [],
            createdAt: new Date().toISOString()
        };

        this.links.unshift(link);
        this.saveLinks();
        this.render();
        this.resetForm();
        this.showToast('链接添加成功！', 'success');
    }

    deleteLink(id) {
        if (confirm('确定要删除这个链接吗？')) {
            this.links = this.links.filter(link => link.id !== id);
            this.saveLinks();
            this.render();
            this.showToast('链接已删除', 'success');
        }
    }

    visitLink(url) {
        window.open(url, '_blank');
    }

    copyLink(url) {
        navigator.clipboard.writeText(url).then(() => {
            this.showToast('链接已复制到剪贴板', 'success');
        }).catch(() => {
            this.showToast('复制失败', 'error');
        });
    }

    editLink(id) {
        const link = this.links.find(l => l.id === id);
        if (!link) return;

        document.getElementById('editLinkId').value = link.id;
        document.getElementById('editTitle').value = link.title;
        document.getElementById('editUrl').value = link.url;
        document.getElementById('editCategory').value = link.category;
        document.getElementById('editTags').value = link.tags.join(', ');

        this.editModal.classList.add('active');
    }

    saveEdit() {
        const id = parseInt(document.getElementById('editLinkId').value);
        const title = document.getElementById('editTitle').value.trim();
        const url = document.getElementById('editUrl').value.trim();
        const category = document.getElementById('editCategory').value;
        const tags = document.getElementById('editTags').value.trim();

        if (!title || !url) return;

        const linkIndex = this.links.findIndex(l => l.id === id);
        if (linkIndex === -1) return;

        // 验证URL格式
        let formattedUrl = url;
        if (!url.match(/^https?:\/\//i)) {
            formattedUrl = 'https://' + url;
        }

        this.links[linkIndex] = {
            ...this.links[linkIndex],
            title,
            url: formattedUrl,
            category,
            tags: tags ? tags.split(',').map(t => t.trim()).filter(t => t) : [],
            updatedAt: new Date().toISOString()
        };

        this.saveLinks();
        this.render();
        this.closeModal();
        this.showToast('链接已更新', 'success');
    }

    closeModal() {
        this.editModal.classList.remove('active');
    }

    getFilteredAndSortedLinks() {
        let filtered = this.links;

        // 分类过滤
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(link => link.category === this.currentFilter);
        }

        // 搜索过滤
        if (this.searchQuery) {
            filtered = filtered.filter(link => {
                const matchTitle = link.title.toLowerCase().includes(this.searchQuery);
                const matchUrl = link.url.toLowerCase().includes(this.searchQuery);
                const matchTags = link.tags.some(tag => tag.toLowerCase().includes(this.searchQuery));
                return matchTitle || matchUrl || matchTags;
            });
        }

        // 排序
        const sorted = [...filtered];
        switch (this.currentSort) {
            case 'oldest':
                sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                break;
            case 'alpha':
                sorted.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
                break;
            case 'alpha-desc':
                sorted.sort((a, b) => b.title.localeCompare(a.title, 'zh-CN'));
                break;
            case 'newest':
            default:
                sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;
        }

        return sorted;
    }

    updateFilterButtons() {
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.category === this.currentFilter);
        });
    }

    updateFilterCounts() {
        const counts = {
            all: this.links.length,
            work: 0,
            study: 0,
            entertainment: 0,
            tools: 0,
            design: 0,
            dev: 0,
            other: 0
        };

        this.links.forEach(link => {
            if (counts.hasOwnProperty(link.category)) {
                counts[link.category]++;
            }
        });

        this.filterBtns.forEach(btn => {
            const category = btn.dataset.category;
            const countEl = btn.querySelector('.filter-count');
            if (countEl) {
                countEl.textContent = counts[category] || 0;
            }
        });
    }

    updateStats() {
        this.totalLinksEl.textContent = this.links.length;

        // 计算分类数
        const categories = new Set(this.links.map(l => l.category));
        this.totalCategoriesEl.textContent = categories.size;

        // 计算今日新增
        const today = new Date().toDateString();
        const todayCount = this.links.filter(link => {
            return new Date(link.createdAt).toDateString() === today;
        }).length;
        this.todayAddedEl.textContent = todayCount;
    }

    getCategoryInfo(category) {
        const categories = {
            work: { label: '工作', emoji: '💼' },
            study: { label: '学习', emoji: '📚' },
            entertainment: { label: '娱乐', emoji: '🎮' },
            tools: { label: '工具', emoji: '🔧' },
            design: { label: '设计', emoji: '🎨' },
            dev: { label: '开发', emoji: '💻' },
            other: { label: '其他', emoji: '📌' }
        };
        return categories[category] || categories.other;
    }

    render() {
        const filteredLinks = this.getFilteredAndSortedLinks();

        // 更新统计
        this.updateFilterCounts();
        this.updateStats();

        // 显示/隐藏空状态
        if (filteredLinks.length === 0) {
            this.linksContainer.style.display = 'none';
            this.emptyState.style.display = 'block';
        } else {
            this.linksContainer.style.display = 'grid';
            this.emptyState.style.display = 'none';
        }

        // 渲染链接卡片
        this.linksContainer.innerHTML = filteredLinks.map(link => {
            const categoryInfo = this.getCategoryInfo(link.category);
            const tagsHtml = link.tags.map(tag => `<span class="tag">#${this.escapeHtml(tag)}</span>`).join('');
            return `
                <div class="link-card category-${link.category}">
                    <div class="link-icon">
                        ${categoryInfo.emoji}
                    </div>
                    <div class="link-content">
                        <div class="link-title">${this.escapeHtml(link.title)}</div>
                        <div class="link-url">${this.escapeHtml(link.url)}</div>
                        ${link.tags.length > 0 ? `<div class="link-tags">${tagsHtml}</div>` : ''}
                    </div>
                    <div class="link-actions">
                        <button class="link-btn btn-visit" onclick="app.visitLink('${this.escapeHtml(link.url)}')" title="访问链接">
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                <path d="M6 6H12M6 9H10M6 12H8M3 4H15C15.5523 4 16 4.44772 16 5V13C16 13.5523 15.5523 14 15 14H3C2.44772 14 2 13.5523 2 13V5C2 4.44772 2.44772 4 3 4Z" stroke="currentColor" stroke-width="1.5"/>
                            </svg>
                        </button>
                        <button class="link-btn btn-copy" onclick="app.copyLink('${this.escapeHtml(link.url)}')" title="复制链接">
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                <rect x="3" y="5" width="10" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
                                <path d="M6 3H14C14.5523 3 15 3.44772 15 4V12" stroke="currentColor" stroke-width="1.5"/>
                            </svg>
                        </button>
                        <button class="link-btn btn-edit" onclick="app.editLink(${link.id})" title="编辑">
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                <path d="M3 14H12M3 14V10M3 14L12.5 4.5C12.8 4.2 13.2 4.2 13.5 4.5L14.5 5.5C14.8 5.8 14.8 6.2 14.5 6.5L5 16H3V14Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </button>
                        <button class="link-btn btn-delete" onclick="app.deleteLink(${link.id})" title="删除">
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                <path d="M4 4H14M14 4V13C14 13.5523 13.5523 14 13 14H5C4.44772 14 4 13.5523 4 13V4Z" stroke="currentColor" stroke-width="1.5"/>
                                <path d="M7 2V4M11 2V4" stroke="currentColor" stroke-width="1.5"/>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    resetForm() {
        this.titleInput.value = '';
        this.urlInput.value = '';
        this.tagsInput.value = '';
        this.titleInput.focus();
    }

    exportData() {
        const dataStr = JSON.stringify(this.links, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `linkvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast('数据已导出', 'success');
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedLinks = JSON.parse(e.target.result);
                if (Array.isArray(importedLinks)) {
                    // 合并导入的数据，避免重复ID
                    const existingIds = new Set(this.links.map(l => l.id));
                    let addedCount = 0;
                    importedLinks.forEach(link => {
                        if (!existingIds.has(link.id)) {
                            this.links.push(link);
                            addedCount++;
                        }
                    });
                    this.saveLinks();
                    this.render();
                    this.showToast(`成功导入 ${addedCount} 个链接`, 'success');
                } else {
                    this.showToast('导入失败：文件格式不正确', 'error');
                }
            } catch (err) {
                this.showToast('导入失败：文件格式不正确', 'error');
            }
            // 清空文件输入
            this.fileInput.value = '';
        };
        reader.readAsText(file);
    }

    saveLinks() {
        localStorage.setItem('linkVault', JSON.stringify(this.links));
    }

    loadLinks() {
        const stored = localStorage.getItem('linkVault');
        return stored ? JSON.parse(stored) : [];
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'success') {
        this.toast.textContent = message;
        this.toast.className = `toast show ${type}`;
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }
}

// 初始化应用
const app = new LinkVault();
