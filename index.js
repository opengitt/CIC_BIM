/*
 * @Descripttion: 
 * @version: 0.x
 * @Author: zhai
 * @Date: 2024-01-25 20:12:04
 * @LastEditors: zhai
 * @LastEditTime: 2024-04-17 18:39:28
 */
import fs from 'fs';
import path from 'path';
import express from 'express';
import formidable from 'formidable';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import jsonServer from 'json-server';
import auth from "json-server-auth";
import multer from 'multer';

const __dirname = dirname(fileURLToPath(import.meta.url));

const server = jsonServer.create()


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.resolve(__dirname, 'uploads'))
    },
    filename: (req, file, cb) => {
        cb(null, `${uuid.v4()}${path.extname(file.originalname)}`)
    },
})

multer({ storage })


// 前端路由
// server.use(history()); 

// Serve static files
server.use(express.static(path.join(__dirname, 'web')));
server.use('/uploads', express.static(path.resolve(__dirname, 'uploads')))

// You must apply the auth middleware before the router
server.use(auth)

server.use(async (req, res, next) => {
    if (req.headers['content-type'] && req.headers['content-type'].includes('multipart/form-data')) {
        // 请求中包含 FormData 对象
        if (req.method == "POST") {
            try {
                const data = {}
                const form = formidable({});
                form.uploadDir = 'tmp'
                const [fields, files] = await form.parse(req);

                req.body = {
                    ...req.body,
                    ...Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value[0]])),
                };

                Object.entries(files).map(([name, file_array]) => {
                    const file = file_array[0];
                    const oldPath = file.filepath;
                    const fileExt = file.originalFilename.split('.').pop()
                    const newPath = path.join('uploads', file.newFilename + "." + fileExt);
                    fs.renameSync(oldPath, newPath);
                    req.body[name] = newPath;
                })

            } catch (err) {
                console.error(err);
            }
        }
    } else {
        // 请求不包含 FormData 对象
    }

    next()
}
)

const router = jsonServer.router(path.resolve(__dirname, 'db.json'))
const middlewares = jsonServer.defaults();
server.use('/api', middlewares, router);

// /!\ Bind the router db to the app
server.db = router.db

// 独立部署
server.listen(8077, () => {
    console.log('JSON Server is running on port 8077')
})