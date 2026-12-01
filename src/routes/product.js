const express = require("express");
const { verfiyToken } = require("../middlewares/authentication");
const { Users } = require("../models/auth");
const multer = require("multer");
const { getRandomId } = require("../utils/global");
const { Products } = require("../models/product");
const { cloudinary } = require("../database/cloudinary");

const storage = multer.memoryStorage();
const upload = multer({ storage });

const router = express.Router();

router.post("/create-product", verfiyToken, upload.fields([{ name: "imageFile" }]), async (req, res) => {

    try {

        const uid = req.uid;

        const user = await Users.findOne({ uid });

        if (!user) {
            return res.status(404).json({ message: "You are Un-authorized", success: false, isError: true })
        }

        const { status, role } = user;

        if (role === "Customer" || status === "In Active") {
            return res.status(401).json({ message: "Access denied!", success: false, isError: true })
        }

        const { title, author, price, stock, description } = req.body;

        if (!title || !author || !price || !stock || !description) {
            return res.status(400).json({ message: "All fields are required", success: false, isError: true })
        }

        let imageUrl = ""
        let publicId = ""

        if (req.files && req.files["imageFile"] && req.files["imageFile"][0]) {
            await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    {
                        folder: "bookStore",
                        type: "upload",
                        resource_type: "auto"
                    },
                    (error, result) => {
                        if (error) {
                            console.error("Cloudinary Error => ", error)
                            return reject(error)
                        }
                        imageUrl = result.secure_url;
                        publicId = result.public_id;
                        resolve();
                    }
                );
                uploadStream.end(req.files["imageFile"][0].buffer);
            });
        }


        const id = getRandomId();

        const productData = { seller_id: uid, id, title, author, price, stock, description, imageUrl, publicId }

        const product = await Products.create(productData);

        await product.save();

        return res.status(201).json({ message: "Product successfully created", success: true, isError: false, product })


    }
    catch (error) {
        console.error("Error => ", error)
        return res.status(500).json({ message: "Something went wrong", success: false, isError: true })
    }

})

module.exports = router;
