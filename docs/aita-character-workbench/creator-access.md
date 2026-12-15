# Studio 创作权限

运营平台维护 AITA_CONTENT 的 studio_permissions，账号 ID 取自 aita 登录服务。部署前仅在该库执行 0017 和 0018。无记录视为 user。user 和 management 均不能进入 Studio，creator 按 studio_login、skill_upload、skill_update 三个开关分别使用网页、上传文件、读写草稿。全局设置、管理授权及发布留给独立运营平台。网页会话每次请求重新判权。已有 aita 会话可经同源 POST /aita/auth/session 传 Bearer 登录，Google 回调仍由账号服务验证。

仅原单用户工作区的所有者标记 legacy_owner=1，保留旧 ID、素材和独立世界书。不得将该标记转给其他账号。新创作者的角色、作品、目标和媒体均使用服务器生成的账号前缀，世界书按 owner 和 file_id 读取。成员发布需运营端后续接入。

技能可传 Bearer ask_ 加 32 个随机字节的无填充 base64url 字符串。凭证由运营侧签发，安全存储原文。studio_skill_keys 仅存前缀之后字符串的 SHA-256 无填充 base64url 摘要、账号和 Unix 秒到期时间。删除对应摘要立即撤销，禁用创作者权限也会即时生效。技能凭证不能交换网页登录。禁止记录凭证、Cookie 或手机号。
