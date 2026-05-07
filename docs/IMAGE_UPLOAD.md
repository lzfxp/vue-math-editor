# 图片上传功能集成文档

## 目录

- [功能概述](#功能概述)
- [前端集成指南](#前端集成指南)
  - [基础使用](#基础使用)
  - [配置服务端上传](#配置服务端上传)
  - [Props 说明](#props-说明)
  - [事件说明](#事件说明)
  - [完整示例](#完整示例)
- [后端接口规范](#后端接口规范)
  - [接口定义](#接口定义)
  - [请求示例](#请求示例)
  - [响应示例](#响应示例)
  - [实现示例](#实现示例)
- [配置说明](#配置说明)
- [常见问题](#常见问题)

---

## 功能概述

vue-math-editor 内置了图片上传功能，支持：

- **点击上传**：通过工具栏按钮选择本地图片上传
- **粘贴上传**：直接粘贴剪贴板中的图片（截图等）
- **服务端上传**：配置上传接口将图片存储到服务器
- **Base64 存储**：无需服务端，图片以 Base64 编码存储

---

## 前端集成指南

### 基础使用

最简单的使用方式，图片将以 Base64 格式存储：

```vue
<template>
  <MathEditor v-model="content" />
</template>

<script setup>
import { ref } from 'vue'
import MathEditor from '@feng/vue-math-editor'

const content = ref('')
</script>
```

### 配置服务端上传

配置后端上传接口，图片将存储到服务器：

```vue
<template>
  <MathEditor
    v-model="content"
    :image-upload-url="uploadUrl"
    :image-upload-headers="uploadHeaders"
    :image-upload-field-name="'file'"
    :image-max-size="10 * 1024 * 1024"
    :accept-image-types="'image/jpeg,image/png,image/gif,image/webp'"
  />
</template>

<script setup>
import { ref } from 'vue'
import MathEditor from '@feng/vue-math-editor'

const content = ref('')

const uploadUrl = 'https://api.example.com/upload/image'
const uploadHeaders = {
  'Authorization': 'Bearer ' + getToken()
}
</script>
```

### Props 说明

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `imageUploadUrl` | `string` | `undefined` | 图片上传接口地址，不配置则使用 Base64 存储 |
| `imageUploadHeaders` | `Record<string, string>` | `{}` | 上传请求的 HTTP 头，用于添加鉴权信息等 |
| `imageUploadFieldName` | `string` | `'file'` | FormData 中文件的字段名 |
| `imageMaxSize` | `number` | `10485760` | 最大文件大小（字节），默认 10MB |
| `acceptImageTypes` | `string` | `'image/jpeg,image/png,image/gif,image/webp'` | 接受的图片 MIME 类型，逗号分隔 |
| `showImageUpload` | `boolean` | `true` | 是否在工具栏显示图片上传按钮 |

### 事件说明

暂无图片相关事件，如需自定义处理，可通过插槽实现。

### 完整示例

#### Vue 3 Composition API

```vue
<template>
  <div class="editor-container">
    <MathEditor
      v-model="content"
      placeholder="开始编辑..."
      :image-upload-url="API_BASE_URL + '/upload/image'"
      :image-upload-headers="{
        'Authorization': 'Bearer ' + token,
        'X-Requested-With': 'XMLHttpRequest'
      }"
      :image-upload-field-name="'image'"
      :image-max-size="5 * 1024 * 1024"
      :accept-image-types="'image/jpeg,image/png'"
      :show-image-upload="true"
      @max-length-exceeded="handleMaxLengthExceeded"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import MathEditor from '@feng/vue-math-editor'

const token = ref(localStorage.getItem('token') || '')
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const content = ref('<p>欢迎使用数学编辑器！</p>')

const handleMaxLengthExceeded = () => {
  alert('内容超出最大长度限制！')
}
</script>

<style scoped>
.editor-container {
  height: 600px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}
</style>
```

#### Vue 3 Options API

```vue
<template>
  <MathEditor
    v-model="content"
    :image-upload-url="uploadUrl"
    :image-upload-headers="headers"
    :image-max-size="maxSize"
  />
</template>

<script>
import MathEditor from '@feng/vue-math-editor'

export default {
  components: { MathEditor },
  data() {
    return {
      content: '',
      uploadUrl: process.env.VUE_APP_UPLOAD_URL,
      headers: {
        'Authorization': `Bearer ${this.$store.state.token}`
      },
      maxSize: 10 * 1024 * 1024 // 10MB
    }
  }
}
</script>
```

#### Nuxt 3 示例

```vue
<template>
  <MathEditor
    v-model="content"
    :image-upload-url="`${$config.public.apiBase}/upload`"
    :image-upload-headers="authHeaders"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import MathEditor from '@feng/vue-math-editor'

const content = ref('')

const authHeaders = computed(() => {
  const { $auth } = useNuxtApp()
  return {
    'Authorization': `Bearer ${$auth.getToken()}`
  }
})
</script>
```

---

## 后端接口规范

### 接口定义

**请求地址**：由前端 `imageUploadUrl` 配置指定

**请求方法**：`POST`

**请求类型**：`multipart/form-data`

**Content-Type**：浏览器自动设置

### 请求示例

```http
POST /api/upload/image HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxkTrZu0gW

------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="file"; filename="screenshot.png"
Content-Type: image/png

[二进制图片数据]
------WebKitFormBoundary7MA4YWxkTrZu0gW--
```

### 响应示例

成功响应（标准格式）：

```json
{
  "code": 0,
  "message": "上传成功",
  "data": {
    "url": "https://cdn.example.com/images/abc123.png"
  }
}
```

成功响应（简化格式）：

```json
{
  "url": "https://cdn.example.com/images/abc123.png"
}
```

失败响应：

```json
{
  "code": 40001,
  "message": "文件大小超出限制"
}
```

**支持的响应格式**（按优先级）：

1. `result.url` - 直接返回 URL
2. `result.data.url` - 标准嵌套格式
3. `result.link` - 备用字段名

### 实现示例

#### Node.js + Express + Multer

```javascript
const express = require('express')
const multer = require('multer')
const path = require('path')

const app = express()

// 配置存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/images/')
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    cb(null, 'img-' + uniqueSuffix + ext)
  }
})

// 文件过滤器
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|png|gif|webp/
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
  const mimetype = allowedTypes.test(file.mimetype)

  if (extname && mimetype) {
    return cb(null, true)
  }
  cb(new Error('只支持 JPEG、PNG、GIF、WebP 格式的图片'))
}

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: fileFilter
})

// 上传接口
app.post('/api/upload/image', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      code: 40000,
      message: '请选择要上传的图片'
    })
  }

  const imageUrl = `${req.protocol}://${req.get('host')}/uploads/images/${req.file.filename}`

  res.json({
    code: 0,
    message: '上传成功',
    data: {
      url: imageUrl,
      filename: req.file.filename,
      size: req.file.size
    }
  })
})

// 静态文件服务
app.use('/uploads/images', express.static('uploads/images'))

app.listen(3000)
```

#### Node.js + NestJS

```typescript
import { Controller, Post, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { diskStorage } from 'multer'
import { extname } from 'path'

@Controller('upload')
export class UploadController {

  @Post('image')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/images',
      filename: (req, file, cb) => {
        const randomName = Array(32).fill(null).map(() => (Math.round(Math.random() * 16)).toString(16)).join('')
        return cb(null, `${randomName}${extname(file.originalname)}`)
      }
    }),
    limits: { fileSize: 10485760 }, // 10MB
    fileFilter: (req, file, cb) => {
      const allowedMimes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
      ]
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true)
      } else {
        cb(new BadRequestException('不支持的文件类型'))
      }
    }
  }))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    const url = `${process.env.CDN_URL}/images/${file.filename}`

    return {
      code: 0,
      message: '上传成功',
      data: {
        url: url,
        size: file.size
      }
    }
  }
}
```

#### Spring Boot (Java)

```java
@RestController
@RequestMapping("/api/upload")
public class UploadController {

    @Value("${upload.path}")
    private String uploadPath;

    @Value("${cdn.domain}")
    private String cdnDomain;

    @PostMapping("/image")
    public ResponseEntity<Map<String, Object>> uploadImage(
            @RequestParam("file") MultipartFile file,
            @RequestHeader(value = "Authorization", required = false) String auth) {

        Map<String, Object> response = new HashMap<>();

        // 验证文件
        if (file.isEmpty()) {
            response.put("code", 40000);
            response.put("message", "文件为空");
            return ResponseEntity.badRequest().body(response);
        }

        // 验证文件类型
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            response.put("code", 40001);
            response.put("message", "只支持图片文件");
            return ResponseEntity.badRequest().body(response);
        }

        // 验证文件大小 (10MB)
        if (file.getSize() > 10 * 1024 * 1024) {
            response.put("code", 40002);
            response.put("message", "文件大小不能超过10MB");
            return ResponseEntity.badRequest().body(response);
        }

        try {
            // 生成文件名
            String originalFilename = file.getOriginalFilename();
            String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String filename = UUID.randomUUID().toString() + extension;

            // 保存文件
            Path path = Paths.get(uploadPath + "/images/" + filename);
            Files.createDirectories(path.getParent());
            Files.write(path, file.getBytes());

            // 返回 URL
            String url = cdnDomain + "/images/" + filename;

            response.put("code", 0);
            response.put("message", "上传成功");
            response.put("data", Map.of("url", url));

            return ResponseEntity.ok(response);

        } catch (IOException e) {
            response.put("code", 50000);
            response.put("message", "上传失败");
            return ResponseEntity.status(500).body(response);
        }
    }
}
```

#### Go + Gin

```go
package main

import (
    "fmt"
    "net/http"
    "path/filepath"
    "strings"
    "time"

    "github.com/gin-gonic/gin"
    "github.com/google/uuid"
)

type UploadResponse struct {
    Code    int         `json:"code"`
    Message string      `json:"message"`
    Data    interface{} `json:"data,omitempty"`
}

type ImageData struct {
    URL      string `json:"url"`
    Filename string `json:"filename"`
    Size     int64  `json:"size"`
}

func uploadImage(c *gin.Context) {
    file, err := c.FormFile("file")
    if err != nil {
        c.JSON(http.StatusBadRequest, UploadResponse{
            Code:    40000,
            Message: "请选择要上传的文件",
        })
        return
    }

    // 验证文件大小 (10MB)
    if file.Size > 10*1024*1024 {
        c.JSON(http.StatusBadRequest, UploadResponse{
            Code:    40002,
            Message: "文件大小不能超过10MB",
        })
        return
    }

    // 验证文件类型
    ext := strings.ToLower(filepath.Ext(file.Filename))
    allowedExts := map[string]bool{
        ".jpg":  true,
        ".jpeg": true,
        ".png":  true,
        ".gif":  true,
        ".webp": true,
    }
    if !allowedExts[ext] {
        c.JSON(http.StatusBadRequest, UploadResponse{
            Code:    40001,
            Message: "只支持 JPG、PNG、GIF、WebP 格式的图片",
        })
        return
    }

    // 生成文件名
    filename := fmt.Sprintf("%s%s", uuid.New().String(), ext)
    filepath := fmt.Sprintf("./uploads/images/%s", filename)

    // 保存文件
    if err := c.SaveUploadedFile(file, filepath); err != nil {
        c.JSON(http.StatusInternalServerError, UploadResponse{
            Code:    50000,
            Message: "上传失败",
        })
        return
    }

    // 返回 URL
    url := fmt.Sprintf("%s/images/%s", "https://cdn.example.com", filename)

    c.JSON(http.StatusOK, UploadResponse{
        Code:    0,
        Message: "上传成功",
        Data: ImageData{
            URL:      url,
            Filename: filename,
            Size:     file.Size,
        },
    })
}

func main() {
    r := gin.Default()

    // 配置静态文件
    r.Static("/images", "./uploads/images")

    // 上传接口
    r.POST("/api/upload/image", uploadImage)

    r.Run(":8080")
}
```

#### PHP

```php
<?php
header('Content-Type: application/json');

// 配置
$uploadDir = __DIR__ . '/uploads/images/';
$cdnDomain = 'https://cdn.example.com';
$maxFileSize = 10 * 1024 * 1024; // 10MB
$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

// 创建目录
if (!file_exists($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

// 验证文件
if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode([
        'code' => 40000,
        'message' => '文件上传失败'
    ]);
    exit;
}

$file = $_FILES['file'];

// 验证文件类型
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mimeType, $allowedTypes)) {
    echo json_encode([
        'code' => 40001,
        'message' => '只支持 JPG、PNG、GIF、WebP 格式的图片'
    ]);
    exit;
}

// 验证文件大小
if ($file['size'] > $maxFileSize) {
    echo json_encode([
        'code' => 40002,
        'message' => '文件大小不能超过10MB'
    ]);
    exit;
}

// 生成文件名
$extension = pathinfo($file['name'], PATHINFO_EXTENSION);
$filename = uniqid('img_', true) . '_' . bin2hex(random_bytes(4)) . '.' . $extension;
$filepath = $uploadDir . $filename;

// 移动文件
if (!move_uploaded_file($file['tmp_name'], $filepath)) {
    echo json_encode([
        'code' => 50000,
        'message' => '保存文件失败'
    ]);
    exit;
}

// 返回结果
echo json_encode([
    'code' => 0,
    'message' => '上传成功',
    'data' => [
        'url' => $cdnDomain . '/images/' . $filename
    ]
]);
?>
```

---

## 配置说明

### 图片大小限制

前端默认限制为 10MB，可通过 `imageMaxSize` prop 调整：

```vue
<!-- 限制为 5MB -->
<MathEditor
  v-model="content"
  :image-max-size="5 * 1024 * 1024"
/>
```

**注意**：后端也应配置相应的文件大小限制。

### 文件类型限制

默认支持 JPEG、PNG、GIF、WebP 格式：

```vue
<MathEditor
  v-model="content"
  accept-image-types="image/jpeg,image/png"
/>
```

### 隐藏上传按钮

如需隐藏工具栏的上传按钮（仅保留粘贴功能）：

```vue
<MathEditor
  v-model="content"
  :show-image-upload="false"
/>
```

---

## 常见问题

### Q1: 上传时提示"未配置图片上传地址"？

**A**: 需要设置 `imageUploadUrl` prop，或者不设置以使用 Base64 存储。

### Q2: 如何支持更大的图片文件？

**A**: 同时调整前端和后端的大小限制：
- 前端：设置 `imageMaxSize` prop
- 后端：调整服务器上传限制（如 `client_max_body_size`）

### Q3: 图片粘贴后不显示？

**A**: 检查：
1. 是否配置了 `imageUploadUrl` 或允许 Base64
2. 网络请求是否成功（查看浏览器开发者工具 Network 面板）
3. 服务端返回格式是否正确

### Q4: 如何使用 CDN？

**A**: 后端上传到 CDN 后返回 CDN URL 即可：

```javascript
// 七牛云示例
const result = await qiniu.uploadFile(file)
const cdnUrl = `https://cdn.your-domain.com/${result.key}`
res.json({ url: cdnUrl })
```

### Q5: 如何实现图片压缩？

**A**: 在上传前使用浏览器 Canvas API 压缩：

```vue
<script setup>
const compressImage = (file, quality = 0.7) => {
  return new Promise((resolve) => {
    const img = new Image()
    img.src = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
      canvas.toBlob(resolve, 'image/jpeg', quality)
    }
  })
}
</script>
```

### Q6: Nginx 上传限制配置

**A**: 修改 nginx.conf：

```nginx
http {
    client_max_body_size 10M;
}

server {
    location /api/upload/image {
        client_max_body_size 10M;
        proxy_pass http://backend;
    }
}
```

### Q7: 如何处理上传进度？

**A**: 组件暂不支持进度显示，建议配合第三方上传组件使用，或通过插槽自定义。

---

## 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0.0 | 2025-01 | 初始版本，支持基础图片上传功能 |

---

## 技术支持

如有问题，请通过以下方式联系：

- GitHub Issues: [项目地址]
- 邮箱: support@example.com
