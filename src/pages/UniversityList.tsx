import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Building2, MapPin, Users, ChevronRight, Star
} from 'lucide-react';
import type { University } from '../types';

// ==================== 数据 ====================

const xbmuUniversity: University = {
  id: 'xbmu',
  name: '西北民族大学',
  shortName: '西北民大',
  logo: 'https://images.unsplash.com/photo-1562774053-701939374585?w=200',
  website: 'https://www.xbmu.edu.cn',
  notificationUrl: 'https://www.xbmu.edu.cn/jwc/jwtz.htm',
  location: '甘肃省兰州市',
  level: '普通本科',
  type: '民族',
  followerCount: 1256,
  isFollowing: false,
  createdAt: '2026-01-01',
  updatedAt: '2026-06-16'
};

// ==================== 组件 ====================

export function UniversityList() {
  const navigate = useNavigate();

  const handleNavigate = () => {
    navigate(`/university/${xbmuUniversity.id}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* 页面标题 */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-3 flex items-center justify-center gap-3">
            <Building2 className="w-8 h-8 text-blue-600" />
            西北民族大学竞赛通知
          </h1>
          <p className="text-gray-600 max-w-lg mx-auto">
            关注西北民族大学教务处最新竞赛通知，获取数学建模、挑战杯、互联网+等竞赛信息
          </p>
        </div>

        {/* 学校卡片 - 居中放大显示 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          onClick={handleNavigate}
          className="bg-white rounded-2xl shadow-lg p-8 cursor-pointer hover:shadow-xl transition-shadow max-w-2xl mx-auto"
        >
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-12 h-12 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h2 className="text-2xl font-bold text-gray-900">
                  {xbmuUniversity.name}
                </h2>
                {xbmuUniversity.isFollowing && (
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                )}
              </div>
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium">
                  {xbmuUniversity.level}
                </span>
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                  {xbmuUniversity.type}
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <MapPin size={14} />
                  {xbmuUniversity.location}
                </span>
                <span className="flex items-center gap-1">
                  <Users size={14} />
                  {xbmuUniversity.followerCount} 关注
                </span>
              </div>
            </div>
            <ChevronRight className="w-8 h-8 text-gray-400 flex-shrink-0" />
          </div>
        </motion.div>

        {/* 说明文字 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="mt-8 text-center"
        >
          <p className="text-gray-500 text-sm flex items-center justify-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            系统每2小时自动从西北民族大学教务处爬取最新竞赛通知
          </p>
        </motion.div>

        {/* 功能介绍 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="bg-white rounded-xl p-6 shadow-sm text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">教务通知</h3>
            <p className="text-sm text-gray-500">自动抓取教务处最新竞赛相关通知</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Star className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">智能筛选</h3>
            <p className="text-sm text-gray-500">自动识别竞赛、比赛、大赛等关键词</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm text-center">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">关注提醒</h3>
            <p className="text-sm text-gray-500">关注学校后自动接收新通知推送</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
