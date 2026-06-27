/* ==========================================
   Todo App - 核心逻辑（含三种算法实现）
   ========================================== */

// ========== 全局状态 ==========
let todos = [];           // 核心数据源（Single Source of Truth）
let currentFilter = 'all'; // 当前筛选状态：all | active | completed

// ========== DOM 元素缓存（避免重复查询） ==========
const todoInput   = document.getElementById('todoInput');
const addBtn      = document.getElementById('addBtn');
const todoList    = document.getElementById('todoList');
const itemsLeft   = document.getElementById('itemsLeft');
const clearBtn    = document.getElementById('clearCompleted');
const filterBtns  = document.querySelectorAll('.filter-btn');
const counts      = {
    all:       document.getElementById('countAll'),
    active:    document.getElementById('countActive'),
    completed: document.getElementById('countCompleted'),
};

// =============================================
//  算法一：CRUD 数据管理算法
// =============================================

/**
 * 加载数据 — localStorage → JSON → 对象数组
 * 对应 Read 操作（首次加载）
 */
function loadTodos() {
    try {
        const raw = localStorage.getItem('todo-app-data');
        if (raw) {
            todos = JSON.parse(raw);
        } else {
            todos = [];
        }
    } catch (e) {
        // 数据损坏 → 回退空数组
        console.warn('数据加载失败，已重置为空列表', e);
        todos = [];
    }
}

/**
 * 保存数据 — 对象数组 → JSON → localStorage
 * 对应 Create / Update / Delete 后的持久化步骤
 */
function saveTodos() {
    try {
        const json = JSON.stringify(todos);
        localStorage.setItem('todo-app-data', json);
    } catch (e) {
        // 存储空间满或隐私模式
        console.error('数据保存失败', e);
    }
}

/**
 * 添加待办 — O(1)
 * 算法：直接追加到数组末尾（栈操作）
 */
function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    // 创建数据对象
    const todo = {
        id:        Date.now(),      // 唯一 ID（时间戳 + 随机数防冲突）
        text:      trimmed,
        completed: false,
        createdAt: new Date().toLocaleString('zh-CN'),
    };

    // O(1) 尾部插入
    todos.push(todo);

    saveTodos();
    render();
    todoInput.value = '';
    todoInput.focus();
}

/**
 * 切换完成状态 — O(n)，需遍历找到目标
 * 算法：Array.find() 线性搜索 + 布尔翻转
 */
function toggleTodo(id) {
    // 线性搜索 → O(n)
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    // 状态翻转 → O(1)
    todo.completed = !todo.completed;
    todo.toggledAt = new Date().toLocaleString('zh-CN');

    saveTodos();
    render();
}

/**
 * 删除待办 — O(n)，需遍历找到索引
 * 算法：Array.findIndex() 线性搜索 + splice 删除
 */
function deleteTodo(id) {
    // 线性搜索索引 → O(n)
    const index = todos.findIndex(t => t.id === id);
    if (index === -1) return;

    // splice(index, 1) → O(n) 最坏情况（删除第一个元素需移动所有后续元素）
    todos.splice(index, 1);

    saveTodos();
    render();
}

// =============================================
//  算法二：过滤筛选算法
// =============================================

/**
 * 根据筛选状态获取对应的待办列表
 * 算法核心：Array.prototype.filter(callback)
 * 时间复杂度：O(n)，必须遍历所有 n 个元素
 * 空间复杂度：O(k)，k = 满足条件的元素数
 */
function getFilteredTodos() {
    switch (currentFilter) {
        case 'active':
            // 只保留未完成的
            return todos.filter(t => !t.completed);

        case 'completed':
            // 只保留已完成的
            return todos.filter(t => t.completed);

        default: // 'all'
            // 不过滤，返回完整列表（slice 保证不可变性）
            return todos.slice();
    }
}

// =============================================
//  渲染引擎（数据 → DOM）
// =============================================

/**
 * 主渲染函数
 * 算法：获取过滤列表 → 遍历 → 创建/更新 DOM 元素
 * 时间复杂度：O(n)，n = 当前显示的待办数
 */
function render() {
    const filtered = getFilteredTodos();

    // 清空列表（批量移除，避免 reflow 抖动）
    todoList.innerHTML = '';

    if (filtered.length === 0) {
        // 空状态由 CSS :empty 伪类处理
        todoList.innerHTML = '';
    }

    // 遍历创建 DOM → O(n)
    filtered.forEach(todo => {
        const li = createTodoElement(todo);
        todoList.appendChild(li);
    });

    // 更新计数器和状态栏
    updateStats();
}

/**
 * 创建单个待办的 DOM 元素
 */
function createTodoElement(todo) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.completed ? ' completed' : '');
    li.dataset.id = todo.id;

    // 复选框
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    // 文本
    const span = document.createElement('span');
    span.className = 'todo-text';
    span.textContent = todo.text;

    // 时间
    const time = document.createElement('span');
    time.className = 'time';
    time.textContent = todo.createdAt.slice(5, 16); // 截短显示

    // 删除按钮
    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.innerHTML = '×';
    delBtn.title = '删除';
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(time);
    li.appendChild(delBtn);

    return li;
}

/**
 * 更新底部统计信息
 */
function updateStats() {
    const activeCount   = todos.filter(t => !t.completed).length;
    const completedCount = todos.length - activeCount;

    // 更新筛选按钮计数
    counts.all.textContent       = todos.length;
    counts.active.textContent    = activeCount;
    counts.completed.textContent = completedCount;

    // 更新剩余项
    itemsLeft.textContent = `剩余 ${activeCount} 项`;

    // 清除已完成按钮状态
    clearBtn.disabled = completedCount === 0;
}

// =============================================
//  事件绑定
// =============================================

// 添加按钮点击
addBtn.addEventListener('click', () => addTodo(todoInput.value));

// 回车键添加
todoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        addTodo(todoInput.value);
    }
});

// 筛选按钮切换
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // 更新 active 状态
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // 切换筛选
        currentFilter = btn.dataset.filter;
        render();
    });
});

// 清除已完成
clearBtn.addEventListener('click', () => {
    // 算法：filter 反向保留未完成的
    // 复杂度：O(n)
    const remaining = todos.filter(t => !t.completed);

    // 如果数量没变 → 无需操作（幂等性）
    if (remaining.length === todos.length) return;

    todos = remaining;
    saveTodos();
    render();
});

// =============================================
//  启动应用
// =============================================
function init() {
    loadTodos();
    render();
    todoInput.focus();
}

// DOM 加载完成后启动
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
