# Sets manual App Store signing on the generated ios/ project (run after `expo prebuild`, before `xcodebuild archive`).
# ios/ is generated and git-ignored, so this is a build step, not a source edit.
require 'xcodeproj'
profiles = { 'Pavurio' => 'Pavurio App Store v2', 'ExpoWidgetsTarget' => 'Pavurio Widgets App Store v2' }
project = Xcodeproj::Project.open('ios/Pavurio.xcodeproj')
project.targets.each do |t|
  next unless profiles[t.name]
  t.build_configurations.each do |c|
    next unless c.name == 'Release'
    c.build_settings['CODE_SIGN_STYLE'] = 'Manual'
    c.build_settings['DEVELOPMENT_TEAM'] = '7WMQ2ZFT77'
    c.build_settings['CODE_SIGN_IDENTITY'] = 'Apple Distribution'
    c.build_settings['CODE_SIGN_IDENTITY[sdk=iphoneos*]'] = 'Apple Distribution'
    c.build_settings['PROVISIONING_PROFILE_SPECIFIER'] = profiles[t.name]
  end
  puts "manual signing: #{t.name}"
end
project.save
