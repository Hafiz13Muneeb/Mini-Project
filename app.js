const express = require('express');
const app = express();

const cookieParser = require('cookie-parser');
app.use(cookieParser());

const bcrypt = require('bcrypt');
const saltRounds = 10;

const multer = require('multer');

const crypto = require('crypto');
const path = require('path');

// const path = require('path');

const jwt = require('jsonwebtoken');
const secret = 'mmm';

const userModel = require('./models/user');
const postModel = require('./models/post');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.set('view engine', 'ejs');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, './public/images/uploads'));
    },
    filename: function (req, file, cb) {
        crypto.randomBytes(12, (err, raw) => {
            const fn = file.originalname;
            const uniqueSuffix = Date.now() + '-' + raw.toString('hex') + path.extname(fn);
            cb(null, file.fieldname + '-' + uniqueSuffix)
        });
    }
});

const upload = multer({ storage: storage })


app.get('/', checker, async (req, res) => {
    let Email;
    jwt.verify(req.cookies.token, secret, (err, email) => {
        if (err) {
            console.error('Token invalid or not present', err);
        } else {
            Email = email;
        };
    });
    const posts = await postModel.find({});
    const userName = await userModel.findOne({ email: jwt.verify(req.cookies.token, secret).email });
    res.render('posts', { title: 'Home Page', currentPage: 'home', posts, userName });
});

app.get('/imgUpload', checker, async (req, res) => {
    res.render('imgUpload', { title: 'Image Upload', currentPage: 'imgUpload' });
});

app.get('/postUpload/:id', checker, async (req, res) => {
    const post = await postModel.findOne({_id:req.params.id});
    res.render('postUpload', { title: 'Post Upload', currentPage: 'postUpload', post });
});

app.post('/postUpload/:id', upload.single('post') ,checker, async (req, res) => {
    const post = await postModel.findOne({ _id: req.params.id });        
    if(req.file){
        post.post = req.file.filename;
    }
    await post.save();
    res.redirect('/profile');
});

app.post('/imgUpload', upload.single('images') ,checker, async (req, res) => {
    const user = await userModel.findOne({ email: jwt.verify(req.cookies.token, secret).email });   
    if(req.file){
        user.profile = req.file.filename;
    }
    await user.save();
    res.redirect('/profile');
});

app.get('/profile', checker, async (req, res) => {
    const token = req.cookies.token;
    const decoded = jwt.verify(token, secret);
    const email = decoded.email;
    const user = await userModel.findOne({ email });
    const allUserPosts = await postModel.find({ userid: user._id });
    if(!user.profile){
        user.profile = 'default.png';
        user.save();
    }
    res.render('profile', { title: 'Profile Page', currentPage: 'profile', allUserPosts, user });
});

app.get('/createPost', checker, async (req, res) => {
    res.render('createPost', { title: 'Create Post', currentPage: 'createPost' });
});

app.get('/edit/:id', checker, async (req, res) => {
    const ediId = req.params.id;
    const post = await postModel.findById(ediId);
    res.render('editPost', { title: 'Edit Post', currentPage: 'editPost', post });
});

app.get('/like/:id', checker, async (req, res) => {
    const postId = req.params.id;
    const post = await postModel.findById(postId);
    const userName = await userModel.findOne({ email: jwt.verify(req.cookies.token, secret).email });
    if (post.whoLiked.includes(userName._id)) {
        post.whoLiked.pop(userName._id);
    } else {
        post.whoLiked.push(userName._id);
    }

    await post.save();
    res.redirect('/');
});

app.post('/edit/:id', checker, async (req, res) => {
    const ediId = req.params.id;
    await postModel.findByIdAndUpdate(ediId, { content: req.body.content });
    res.redirect('/profile');
});

app.get('/delete/:id', checker, async (req, res) => {
    const delId = req.params.id;
    await postModel.findByIdAndDelete(delId);
    res.redirect('/profile');
});

app.post('/createPost', checker, upload.single('images'), async (req, res) => {
    const token = req.cookies.token;
    const decoded = jwt.verify(token, secret);
    const email = decoded.email;
    const user = await userModel.findOne({ email });
    const userid = user._id;
    const { content, image } = req.body;

    const newPost = new postModel({
        content,
        userid,
        image
    });
    await newPost.save();

    if (!user.post) {
        user.post = [];
    }

    user.post.push(newPost._id);
    await user.save();
    res.redirect('/profile');
});

app.get('/login', (req, res) => {
    res.render('login', { title: 'Log in Page', currentPage: 'login' });

});

app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await userModel.findOne({ email });
    if (user) {
        bcrypt.compare(password, user.password, (err, result) => {
            if (result) {
                const token = jwt.sign({ email }, secret);
                res.cookie('token', token).redirect('/');
            } else {
                return res.status(401).render('404', { title: 'Something went wrong.', currentPage: '404' });
            }
        });
    } else if (email === 'admin@gmail.com' && password === 'admin123') {
        const allUsers = await userModel.find({});
        res.render('admin', { allUsers, title: 'Admin Page', currentPage: 'admin' });
    } else if (!user) {
        return res.status(401).render('error', { msg: 'Email or password is wrong', title: 'Something went wrong.', currentPage: '404' });
    } else return res.render('404', { data: req.body, msg: 'Email or password is wrong', title: 'Something went wrong.', currentPage: '404' });
});

app.get('/logout', (req, res) => {
    res.clearCookie('token').redirect('/');
});

app.get('/register', (req, res) => {
    res.render('reg', { title: 'Register Page', currentPage: 'register' });
});

app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    const user = await userModel.findOne({ email });
    if (user) {
        return res.status(400).render('error', { msg: 'User already exists', title: 'Something went wrong.', currentPage: '404' });
    } else if (password.length < 6) {
        return res.status(400).render('error', { msg: 'Password must be at least 6 characters', title: 'Something went wrong.', currentPage: '404' });
    } else {
        const hashedPassword = bcrypt.hashSync(password, saltRounds);
        const newUser = new userModel({
            username,
            email,
            password: hashedPassword,
        });
        await newUser.save();
    }

    const token = jwt.sign({ email }, secret);
    res.cookie('token', token).redirect('/');
});

app.get('/mbl', (req, res) => {
    res.render('MBL', { title: 'Must Be Login', currentPage: 'mbl' });
});

app.use('/:id', (req, res) => {
    res.status(404).render('404', { title: 'Something went wrong.', currentPage: '404' });
});

function checker(req, res, next) {
    if (!req.cookies.token) {
        res.redirect('/mbl');
    }
    else {
        next();
    }
};

const port = 3000;
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});