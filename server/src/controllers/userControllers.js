import { getAllUsers, getUserById } from "../models/userModels.js";

export const getUsers = async (req, res) => {
        const users = await getAllUsers();
        res.status(200).json({
            success: true,
            data: users 
        })      
}

export const getUser = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        const err = new Error('User id must be a positive whole number');
        err.status = 400;
        throw err;
    }

    const user = await getUserById(id);

    if (!user) {
        const err = new Error('User not found');
        err.status = 404;
        throw err;
    }

    res.status(200).json({
        success: true,
        data: user
    });
};