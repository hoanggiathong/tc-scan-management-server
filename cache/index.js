const memjs = require('memjs');

const { promisify } = require('util');

const mc = memjs.Client.create(
    process.env.MEMCACHER_SERVERS || 'localhost:11211',
    { failover: true }
);


const mcGet = promisify(mc.get).bind(mc);
const mcSet = promisify(mc.set).bind(mc);
const mcDelete = promisify(mc.delete).bind(mc);
const mcClose = promisify(mc.close).bind(mc);
const mcAdd = promisify(mc.add).bind(mc);
module.exports = {
    mcGet,
    mcSet,
    mcDelete,
    mcClose,
    mcAdd,
}