import { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Shield, Power, Battery, MapPin, Settings, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const Devices = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    fetchDevices();
  }, []);

  const fetchDevices = async () => {
    try {
      const response = await axios.get('/api/devices');
      setDevices(response.data.devices);
    } catch (error) {
      toast.error('Failed to fetch devices');
    } finally {
      setLoading(false);
    }
  };

  const toggleArmed = async (deviceId, currentState) => {
    try {
      await axios.patch(`/api/devices/${deviceId}/arm`, {
        isArmed: !currentState
      });
      toast.success(`Device ${!currentState ? 'armed' : 'disarmed'}`);
      fetchDevices();
    } catch (error) {
      toast.error('Failed to update device');
    }
  };

  const deleteDevice = async (deviceId) => {
    if (!window.confirm('Are you sure you want to delete this device?')) return;

    try {
      await axios.delete(`/api/devices/${deviceId}`);
      toast.success('Device deleted');
      fetchDevices();
    } catch (error) {
      toast.error('Failed to delete device');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online':
        return 'bg-green-100 text-green-800';
      case 'offline':
        return 'bg-gray-100 text-gray-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Devices</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Device
        </button>
      </div>

      {devices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No devices found</h3>
          <p className="text-gray-600 mb-4">Get started by adding your first Tripwire device</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Device
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices.map((device) => (
            <div key={device._id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className={`p-2 rounded-lg ${device.isArmed ? 'bg-green-100' : 'bg-gray-100'}`}>
                      <Shield className={`h-6 w-6 ${device.isArmed ? 'text-green-600' : 'text-gray-400'}`} />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-lg font-semibold text-gray-900">{device.name}</h3>
                      <p className="text-sm text-gray-500">{device.deviceId}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(device.status)}`}>
                    {device.status}
                  </span>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="h-4 w-4 mr-2" />
                    <span>{device.location.zone}</span>
                  </div>

                  {device.battery && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Battery className="h-4 w-4 mr-2" />
                      <span>{device.battery.level}%</span>
                      <div className="ml-2 flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            device.battery.level > 50
                              ? 'bg-green-500'
                              : device.battery.level > 20
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: `${device.battery.level}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center text-sm text-gray-600">
                    <Settings className="h-4 w-4 mr-2" />
                    <span>Sensitivity: {device.settings?.sensitivity || 5}/10</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <button
                    onClick={() => toggleArmed(device._id, device.isArmed)}
                    className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      device.isArmed
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                    }`}
                  >
                    <Power className="h-4 w-4 mr-1" />
                    {device.isArmed ? 'Disarm' : 'Arm'}
                  </button>

                  <button
                    onClick={() => deleteDevice(device._id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Devices;
