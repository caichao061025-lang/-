const postForm = document.querySelector("#postForm");
const postList = document.querySelector("#postList");
const filterCategory = document.querySelector("#filterCategory");
const postTemplate = document.querySelector("#postTemplate");
const statusBar = document.querySelector("#statusBar");

let posts = [];

function setStatus(message, isError = false) {
  statusBar.textContent = message;
  statusBar.className = isError ? "status error" : "status";
}

function formatTime(isoString) {
  return new Date(isoString).toLocaleString("zh-CN", {
    hour12: false,
  });
}

function renderPosts() {
  const activeCategory = filterCategory.value;
  postList.innerHTML = "";

  const filteredPosts = posts.filter((post) => activeCategory === "全部" || post.category === activeCategory);

  if (filteredPosts.length === 0) {
    postList.innerHTML = '<li class="post-item">暂无帖子，快来发布第一条吧！</li>';
    return;
  }

  filteredPosts.forEach((post) => {
    const node = postTemplate.content.cloneNode(true);
    node.querySelector(".post-title").textContent = post.title;
    node.querySelector(".post-category").textContent = post.category;
    node.querySelector(".post-content").textContent = post.content;
    node.querySelector(".post-time").textContent = formatTime(post.createdAt);

    const likeBtn = node.querySelector(".like-btn");
    likeBtn.dataset.id = post.id;
    likeBtn.querySelector("span").textContent = post.likes;

    postList.appendChild(node);
  });
}

async function fetchPosts() {
  setStatus("正在加载帖子...");
  const response = await fetch("/api/posts");
  if (!response.ok) {
    throw new Error("加载帖子失败");
  }
  posts = await response.json();
  renderPosts();
  setStatus(`已加载 ${posts.length} 条帖子`);
}

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(postForm);

  const payload = {
    title: String(formData.get("title")).trim(),
    category: String(formData.get("category")).trim(),
    content: String(formData.get("content")).trim(),
  };

  if (!payload.title || !payload.content) {
    setStatus("标题和内容不能为空", true);
    return;
  }

  try {
    setStatus("正在发布...");
    const response = await fetch("/api/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || "发布失败");
    }

    const newPost = await response.json();
    posts.unshift(newPost);
    renderPosts();
    postForm.reset();
    setStatus("发布成功");
  } catch (error) {
    setStatus(error.message, true);
  }
});

filterCategory.addEventListener("change", () => {
  renderPosts();
});

postList.addEventListener("click", async (event) => {
  const target = event.target.closest(".like-btn");
  if (!target) return;

  try {
    const postId = target.dataset.id;
    const response = await fetch(`/api/posts/${postId}/like`, {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error("点赞失败");
    }

    const updated = await response.json();
    posts = posts.map((post) => (post.id === updated.id ? updated : post));
    renderPosts();
    setStatus("点赞成功");
  } catch (error) {
    setStatus(error.message, true);
  }
});

fetchPosts().catch((error) => {
  setStatus(error.message, true);
});
