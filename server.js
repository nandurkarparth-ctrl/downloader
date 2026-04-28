// 🔥 TEMP FIX for SSL (important for your error)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");
const cors = require("cors");

const app = express();
app.use(cors());

// ✅ Home route
const archiver = require("archiver");

app.get("/download-all", async (req, res) => {
    const urls = req.query.urls;

    if (!urls) return res.send("No images");

    const imageUrls = JSON.parse(urls);

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", "attachment; filename=images.zip");

    const archive = archiver("zip");
    archive.pipe(res);

    for (let i = 0; i < imageUrls.length; i++) {
        try {
            const response = await axios.get(imageUrls[i], {
                responseType: "arraybuffer",
                headers: { "User-Agent": "Mozilla/5.0" }
            });

            archive.append(response.data, { name: `image_${i}.jpg` });
        } catch {}
    }

    archive.finalize();
});

// ==========================
// ✅ DOWNLOAD IMAGE (STRONG)
// ==========================
app.get("/download", async (req, res) => {
    const url = req.query.url;

    if (!url) {
        return res.send("❌ No URL provided");
    }

    try {
        const response = await axios.get(url, {
            responseType: "arraybuffer",
            timeout: 15000,
            headers: {
                "User-Agent": "Mozilla/5.0"
            }
        });

        const contentType = response.headers["content-type"] || "image/jpeg";

        res.setHeader("Content-Disposition", "attachment; filename=image");
        res.setHeader("Content-Type", contentType);

        res.send(response.data);

    } catch (err) {
        console.log("DOWNLOAD ERROR:", err.message);
        res.send("❌ Download failed");
    }
});


// ==========================
// ✅ EXTRACT IMAGES
// ==========================
app.get("/extract", async (req, res) => {
    const url = req.query.url;

    if (!url) {
        return res.send("❌ No URL provided");
    }

    try {
        const { data } = await axios.get(url, {
            headers: {
                "User-Agent": "Mozilla/5.0"
            }
        });

        const $ = cheerio.load(data);
        let images = [];

        $("img").each((i, el) => {
            let src = $(el).attr("src");

            if (src) {
                // Convert relative → full URL
                if (!src.startsWith("http")) {
                    const base = new URL(url).origin;
                    src = base + src;
                }
                images.push(src);
            }
        });

        res.json(images);

    } catch (err) {
        console.log("EXTRACT ERROR:", err.message);
        res.send("❌ Error extracting images");
    }
});


// ==========================
// 🚀 START SERVER
// ==========================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});