require 'xcodeproj'
path, version, build_number = ARGV
project = Xcodeproj::Project.open(path)
target = project.targets.find { |t| t.name == 'App' }
abort 'App target missing' unless target
group = project.main_group.find_subpath('App', false)
abort 'App group missing' unless group
file = group.files.find { |f| f.path == 'PrivacyInfo.xcprivacy' } || group.new_file('PrivacyInfo.xcprivacy')
target.resources_build_phase.add_file_reference(file) unless target.resources_build_phase.files_references.include?(file)
target.build_configurations.each do |config|
  config.build_settings['MARKETING_VERSION'] = version
  config.build_settings['CURRENT_PROJECT_VERSION'] = build_number
end
project.save
