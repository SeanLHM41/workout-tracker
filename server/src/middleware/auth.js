const requireAuth = (req, res, next) => {
    req.userId = 1;
    next();
}


export default requireAuth;