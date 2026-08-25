# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
#
# 唯一宿主机入口（nginx）。build context 为仓库根目录。

FROM nginx:1.27-alpine

COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
